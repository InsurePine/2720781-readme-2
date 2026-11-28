import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { InvalidBrokerMessageError } from '@project/shared-core';
import type {
  PostsSnapshotPage,
  UsersSnapshotPage,
} from '@project/shared-core';
import { Model, mongo } from 'mongoose';
import { randomUUID } from 'node:crypto';
import {
  AnnouncedPost,
  MailingPost,
  MailingRun,
  MailingState,
  MailingUser,
} from './mailing.model';

@Injectable()
export class MailingRepository {
  constructor(
    @InjectModel(MailingRun.name)
    private readonly mailingRuns: Model<MailingRun>,
    @InjectModel(MailingState.name)
    private readonly mailingStates: Model<MailingState>,
    @InjectModel(MailingUser.name)
    private readonly mailingUsers: Model<MailingUser>,
    @InjectModel(MailingPost.name)
    private readonly mailingPosts: Model<MailingPost>,
    @InjectModel(AnnouncedPost.name)
    private readonly announcedPosts: Model<AnnouncedPost>,
  ) {}

  async acquireLock(leaseMs: number) {
    await this.ignoreDuplicate(() =>
      this.mailingStates
        .updateOne(
          { _id: 'newsletter' },
          { $setOnInsert: { _id: 'newsletter' } },
          { upsert: true },
        )
        .exec(),
    );
    const now = new Date();
    const leaseToken = randomUUID();
    const state = await this.mailingStates
      .findOneAndUpdate(
        {
          _id: 'newsletter',
          $or: [
            { lockedUntil: { $exists: false } },
            { lockedUntil: { $lte: now } },
          ],
        },
        {
          $set: { leaseToken, lockedUntil: new Date(now.getTime() + leaseMs) },
        },
        { returnDocument: 'after' },
      )
      .lean()
      .exec();
    return state ? leaseToken : null;
  }

  async renewLock(token: string, leaseMs: number) {
    const result = await this.mailingStates
      .updateOne(
        { _id: 'newsletter', leaseToken: token },
        { $set: { lockedUntil: new Date(Date.now() + leaseMs) } },
      )
      .exec();
    if (result.matchedCount !== 1)
      throw new Error('Утрачена блокировка рассылки');
  }

  async releaseLock(token: string) {
    await this.mailingStates
      .updateOne(
        { _id: 'newsletter', leaseToken: token },
        { $unset: { leaseToken: 1, lockedUntil: 1 } },
      )
      .exec();
  }

  async findCurrentRun() {
    const state = await this.mailingStates.findById('newsletter').lean().exec();
    return state?.activeRunId ? this.findRunById(state.activeRunId) : null;
  }

  findRunById(id: string) {
    return this.mailingRuns.findById(id).lean().exec();
  }

  async createRun(token: string, pageSize: number) {
    const state = await this.mailingStates.findById('newsletter').lean().exec();
    const run = await this.mailingRuns.create({
      _id: randomUUID(),
      periodStart: state?.processedUntil ?? new Date(0),
      cutoffAt: new Date(),
      pageSize,
    });
    const result = await this.mailingStates
      .updateOne(
        { _id: 'newsletter', leaseToken: token },
        { $set: { activeRunId: run._id } },
      )
      .exec();
    if (result.matchedCount !== 1)
      throw new Error('Утрачена блокировка рассылки');
    return run.toObject();
  }

  saveUsersPage(page: UsersSnapshotPage) {
    return this.saveSnapshotPage(page, 'users', (user) =>
      this.mailingUsers
        .updateOne(
          { _id: `${page.runId}:${user.id}` },
          {
            $setOnInsert: {
              runId: page.runId,
              userId: user.id,
              email: user.email,
            },
          },
          { upsert: true },
        )
        .exec(),
    );
  }

  savePostsPage(page: PostsSnapshotPage) {
    return this.saveSnapshotPage(page, 'posts', (post) =>
      this.mailingPosts
        .updateOne(
          { _id: `${page.runId}:${post.id}` },
          {
            $setOnInsert: {
              runId: page.runId,
              postId: post.id,
              title: post.title,
              publishedAt: new Date(post.publishedAt),
            },
          },
          { upsert: true },
        )
        .exec(),
    );
  }

  async findUnannouncedPosts(run: MailingRun) {
    const posts = await this.mailingPosts
      .find({
        runId: run._id,
        publishedAt: {
          $lt: run.cutoffAt,
        },
      })
      .sort({ publishedAt: 1, postId: 1 })
      .lean()
      .exec();
    const known = await this.announcedPosts
      .find({ _id: { $in: posts.map((post) => post.postId) } })
      .select({ _id: 1 })
      .lean()
      .exec();
    const ids = new Set(known.map((post) => post._id));
    return posts.filter((post) => !ids.has(post.postId));
  }

  findRecipientsPage(runId: string, limit: number, after?: string) {
    return this.mailingUsers
      .find({ runId, ...(after ? { userId: { $gt: after } } : {}) })
      .sort({ userId: 1 })
      .limit(limit)
      .lean()
      .exec();
  }

  countRecipients(runId: string) {
    return this.mailingUsers.countDocuments({ runId }).exec();
  }

  countPublications(runId: string) {
    return this.mailingPosts.countDocuments({ runId }).exec();
  }

  async updateRun(runId: string, fields: Partial<MailingRun>) {
    await this.mailingRuns.updateOne({ _id: runId }, { $set: fields }).exec();
  }

  async completeRun(run: MailingRun, token: string, leaseMs: number) {
    const hasRecipients = (await this.countRecipients(run._id)) > 0;
    if (hasRecipients) {
      for (const [index, id] of run.postIds.entries()) {
        if (index % 100 === 0) await this.renewLock(token, leaseMs);
        await this.ignoreDuplicate(() =>
          this.announcedPosts
            .updateOne(
              { _id: id },
              { $setOnInsert: { runId: run._id } },
              { upsert: true },
            )
            .exec(),
        );
      }
    }
    await this.renewLock(token, leaseMs);
    if (hasRecipients) {
      const { matchedCount } = await this.mailingStates
        .updateOne(
          { _id: 'newsletter', leaseToken: token },
          { $max: { processedUntil: run.cutoffAt } },
        )
        .exec();
      if (matchedCount !== 1) throw new Error('Утрачена блокировка рассылки');
    }
    await this.updateRun(run._id, {
      status: 'completed',
      completedAt: new Date(),
    });
  }

  private async saveSnapshotPage<T>(
    page: { runId: string; items: T[]; after?: string; nextAfter?: string },
    source: 'users' | 'posts',
    save: (item: T) => Promise<unknown>,
  ) {
    const run = await this.findRunById(page.runId);
    const cursor = `${source}After` as const;
    const done = `${source}Done` as const;
    if (
      !run ||
      run.status !== 'collecting' ||
      run[done] ||
      run[cursor] !== (page.after ?? '')
    )
      return;
    if (
      page.items.length > run.pageSize ||
      Boolean(page.nextAfter) !== (page.items.length === run.pageSize)
    )
      throw new InvalidBrokerMessageError('Некорректный размер страницы');
    for (const item of page.items) await this.ignoreDuplicate(() => save(item));
    await this.mailingRuns
      .updateOne(
        {
          _id: run._id,
          status: 'collecting',
          [cursor]: run[cursor],
          [done]: false,
        },
        {
          $set: {
            [cursor]: page.nextAfter ?? run[cursor],
            [done]: !page.nextAfter,
          },
        },
      )
      .exec();
  }

  private async ignoreDuplicate(work: () => Promise<unknown>) {
    try {
      await work();
    } catch (error) {
      if (!(error instanceof mongo.MongoServerError && error.code === 11000))
        throw error;
    }
  }
}
