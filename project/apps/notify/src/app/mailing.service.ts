import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  NotificationEvent,
  PostsSnapshotPage,
  RabbitPublisher,
  UsersSnapshotPage,
} from '@project/shared-core';
import type { MailingRun } from './mailing.model';
import { formatMailing } from './mailing-message';
import { MailingRepository } from './mailing.repository';
import { NotificationRepository } from './notification.repository';
import { NotificationService } from './notification.service';

@Injectable()
export class MailingService {
  private readonly logger = new Logger(MailingService.name);

  constructor(
    private readonly mailingRepository: MailingRepository,
    private readonly notificationRepository: NotificationRepository,
    private readonly notificationService: NotificationService,
    private readonly rabbitPublisher: RabbitPublisher,
    private readonly configService: ConfigService,
  ) {}

  private get lockDuration() {
    return this.configService.getOrThrow<number>('NOTIFY_LEASE_MS');
  }

  async startOrResumeMailing() {
    try {
      await this.enqueueScheduledEmailDelivery();
      return await this.startOrResumeRun();
    } catch {
      throw new ServiceUnavailableException(
        'Не удалось запустить рассылку; повторный запрос продолжит её',
      );
    }
  }

  private enqueueScheduledEmailDelivery() {
    return this.rabbitPublisher.publish(
      this.configService.getOrThrow<string>('RABBITMQ_QUEUE'),
      NotificationEvent.SendQueued,
      {},
    );
  }

  private async startOrResumeRun() {
    const lockToken = await this.mailingRepository.acquireLock(
      this.lockDuration,
    );
    if (!lockToken) return this.getCurrentMailingStatus();
    try {
      const run = await this.getOrCreateRun(lockToken);
      await this.scheduleNextStep(run);
      return await this.getMailingStatus(run);
    } finally {
      await this.mailingRepository.releaseLock(lockToken);
    }
  }

  private async getCurrentMailingStatus() {
    const run = await this.mailingRepository.findCurrentRun();
    if (!run || run.status === 'completed')
      throw new ServiceUnavailableException(
        'Рассылка запускается; повторите запрос',
      );
    return this.getMailingStatus(run);
  }

  private async getOrCreateRun(lockToken: string) {
    const run = await this.mailingRepository.findCurrentRun();
    if (run && run.status !== 'completed') return run;
    return this.mailingRepository.createRun(
      lockToken,
      this.configService.getOrThrow<number>('MAILING_PAGE_SIZE'),
    );
  }

  private async scheduleNextStep(run: MailingRun) {
    if (run.status === 'collecting' && !(run.usersDone && run.postsDone)) {
      if (!run.usersDone) await this.requestUsersPage(run);
      if (!run.postsDone) await this.requestPostsPage(run);
      return;
    }
    await this.enqueueMailingContinuation(run._id);
  }

  async saveUsersSnapshot(page: UsersSnapshotPage) {
    await this.mailingRepository.saveUsersPage(page);
    await this.advanceAfterSnapshot(page.runId, 'users');
  }

  async savePostsSnapshot(page: PostsSnapshotPage) {
    await this.mailingRepository.savePostsPage(page);
    await this.advanceAfterSnapshot(page.runId, 'posts');
  }

  private async advanceAfterSnapshot(runId: string, source: 'users' | 'posts') {
    const run = await this.mailingRepository.findRunById(runId);
    if (!run || run.status !== 'collecting') return;
    if (run.usersDone && run.postsDone) {
      await this.enqueueMailingContinuation(runId);
    } else if (source === 'users' && !run.usersDone) {
      await this.requestUsersPage(run);
    } else if (source === 'posts' && !run.postsDone) {
      await this.requestPostsPage(run);
    }
  }

  private requestUsersPage(run: MailingRun) {
    return this.rabbitPublisher.publish(
      this.configService.getOrThrow<string>('RABBITMQ_USER_QUEUE'),
      NotificationEvent.UsersRequest,
      {
        runId: run._id,
        limit: run.pageSize,
        after: run.usersAfter || undefined,
      },
    );
  }

  private requestPostsPage(run: MailingRun) {
    return this.rabbitPublisher.publish(
      this.configService.getOrThrow<string>('RABBITMQ_BLOG_QUEUE'),
      NotificationEvent.PostsRequest,
      {
        runId: run._id,
        limit: run.pageSize,
        after: run.postsAfter || undefined,
        to: run.cutoffAt.toISOString(),
      },
    );
  }

  private enqueueMailingContinuation(runId: string) {
    return this.rabbitPublisher.publish(
      this.configService.getOrThrow<string>('RABBITMQ_QUEUE'),
      NotificationEvent.Continue,
      { runId },
    );
  }

  async continueMailing(runId: string) {
    const currentRun = await this.mailingRepository.findCurrentRun();
    if (
      !currentRun ||
      currentRun._id !== runId ||
      currentRun.status === 'completed'
    )
      return;
    const lockToken = await this.mailingRepository.acquireLock(
      this.lockDuration,
    );
    if (!lockToken) {
      if (currentRun.status === 'preparing' || currentRun.status === 'sending')
        return;
      throw new Error('Рассылка занята другим обработчиком');
    }
    const renewLock = () =>
      this.mailingRepository.renewLock(lockToken, this.lockDuration);
    try {
      const run = await this.mailingRepository.findRunById(runId);
      if (
        !run ||
        run.status === 'completed' ||
        !run.usersDone ||
        !run.postsDone
      )
        return;
      const preparedRun = await this.prepareMailingMessage(run, renewLock);
      await this.enqueueRecipientEmails(preparedRun, renewLock);
      await this.deliverMailing(preparedRun, lockToken, renewLock);
    } finally {
      await this.mailingRepository.releaseLock(lockToken);
    }
  }

  private async prepareMailingMessage(
    run: MailingRun,
    renewLock: () => Promise<void>,
  ) {
    if (run.status !== 'collecting') return run;
    const posts = await this.mailingRepository.findUnannouncedPosts(run);
    await renewLock();
    const fields = {
      ...formatMailing(
        posts,
        this.configService.getOrThrow<string>('BLOG_PUBLIC_URL'),
      ),
      subject: this.configService.getOrThrow<string>('MAILING_SUBJECT'),
      postIds: posts.map((post) => post.postId),
      status: 'preparing' as const,
    };
    await this.mailingRepository.updateRun(run._id, fields);
    return { ...run, ...fields };
  }

  private async enqueueRecipientEmails(
    run: MailingRun,
    renewLock: () => Promise<void>,
  ) {
    if (run.status !== 'preparing' || !run.postIds.length) return;
    let afterId: string | undefined;
    while (true) {
      await renewLock();
      const recipients = await this.mailingRepository.findRecipientsPage(
        run._id,
        run.pageSize,
        afterId,
      );
      if (!recipients.length) return;
      await this.notificationRepository.enqueueMailingRecipients(
        run,
        recipients,
      );
      afterId = recipients[recipients.length - 1]!.userId;
    }
  }

  private async deliverMailing(
    run: MailingRun,
    lockToken: string,
    renewLock: () => Promise<void>,
  ) {
    await renewLock();
    await this.mailingRepository.updateRun(run._id, { status: 'sending' });
    const sent = await this.notificationService.sendDueEmails(
      run._id,
      renewLock,
    );
    await renewLock();
    const remaining = await this.notificationRepository.countMailing(
      run._id,
      false,
    );
    if (remaining)
      await this.mailingRepository.updateRun(run._id, { status: 'retry' });
    else
      await this.mailingRepository.completeRun(
        run,
        lockToken,
        this.lockDuration,
      );
    this.logger.log(
      `Рассылка ${run._id}: отправлено ${sent}, осталось ${remaining}`,
    );
  }

  private async getMailingStatus(run: MailingRun) {
    const [recipientCount, publicationCount, sentCount, pendingCount] =
      await Promise.all([
        this.mailingRepository.countRecipients(run._id),
        run.status === 'collecting'
          ? this.mailingRepository.countPublications(run._id)
          : run.postIds.length,
        this.notificationRepository.countMailing(run._id, true),
        this.notificationRepository.countMailing(run._id, false),
      ]);
    return {
      runId: run._id,
      status: run.status,
      recipientCount,
      publicationCount,
      sentCount,
      pendingCount,
    };
  }
}
