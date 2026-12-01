import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationEvent, RabbitPublisher } from '@project/shared-core';
import type { Post } from '@project/shared-types' with { 'resolution-mode': 'import' };
import type { PostEntity } from './post.entity';

const MAX_NOTIFICATION_TITLE_LENGTH = 1000;

@Injectable()
export class PostEventsService {
  private readonly commentQueue: string;

  constructor(
    private readonly rabbitPublisher: RabbitPublisher,
    config: ConfigService,
  ) {
    this.commentQueue = config.getOrThrow<string>('RABBITMQ_COMMENT_QUEUE');
  }

  publishPostChanged(post: PostEntity) {
    if (post.data.status === 'draft') {
      return this.rabbitPublisher.publish(NotificationEvent.PostRemoved, {
        id: post.data.id,
      });
    }
    return this.rabbitPublisher.publish(NotificationEvent.PostPublished, {
      id: post.data.id,
      title: this.getTitle(post.data).slice(0, MAX_NOTIFICATION_TITLE_LENGTH),
      publishedAt: post.data.publishedAt,
    });
  }

  async publishPostDeleted(identifier: string) {
    const payload = { id: identifier };
    await this.rabbitPublisher.publish(NotificationEvent.PostDeleted, payload);
    await this.rabbitPublisher.publish(
      NotificationEvent.PostDeleted,
      payload,
      this.commentQueue,
    );
  }

  private getTitle(post: Post) {
    switch (post.type) {
      case 'video':
      case 'text':
        return post.title;
      case 'quote':
        return `${post.quote} — ${post.quoteAuthor}`;
      case 'photo':
        return 'Фотография';
      case 'link':
        return post.description || post.url;
    }
  }
}
