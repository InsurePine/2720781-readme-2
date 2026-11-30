import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type {
  PostPublishedEvent,
  UserCreatedEvent,
} from '@project/shared-core';
import { MailingPost, Subscriber } from './mailing.model';

@Injectable()
export class MailingRepository {
  constructor(
    @InjectModel(Subscriber.name)
    private readonly subscribers: Model<Subscriber>,
    @InjectModel(MailingPost.name) private readonly posts: Model<MailingPost>,
  ) {}

  saveSubscriber(event: UserCreatedEvent) {
    return this.subscribers
      .updateOne(
        { _id: event.id },
        { $set: { email: event.email } },
        { upsert: true },
      )
      .exec();
  }

  savePublication(event: PostPublishedEvent) {
    return this.posts
      .updateOne(
        { _id: event.id },
        {
          $set: {
            title: event.title,
            publishedAt: new Date(event.publishedAt),
            active: true,
          },
        },
        { upsert: true },
      )
      .exec();
  }

  removePublication(id: string) {
    return this.posts
      .updateOne({ _id: id }, { $set: { active: false } })
      .exec();
  }

  findSubscribers() {
    return this.subscribers.find().lean().exec();
  }

  findPendingPosts() {
    return this.posts
      .find({ sent: false, active: true })
      .sort({ publishedAt: 1, _id: 1 })
      .lean()
      .exec();
  }

  recordDelivery(userId: string, postIds: string[]) {
    return this.subscribers
      .updateOne(
        { _id: userId },
        { $addToSet: { deliveredPostIds: { $each: postIds } } },
      )
      .exec();
  }

  async markPostsSent(postIds: string[]) {
    await this.posts
      .updateMany({ _id: { $in: postIds } }, { $set: { sent: true } })
      .exec();
    await this.subscribers
      .updateMany({}, { $pull: { deliveredPostIds: { $in: postIds } } })
      .exec();
  }
}
