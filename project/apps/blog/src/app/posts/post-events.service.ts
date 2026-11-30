import { Injectable } from '@nestjs/common';
import { NotificationEvent, RabbitPublisher } from '@project/shared-core';
import type { Post } from '@project/shared-types' with { 'resolution-mode': 'import' };
import type { PostEntity } from './post.entity';

@Injectable()
export class PostEventsService {
  constructor(private readonly rabbitPublisher: RabbitPublisher) {}

  publishPostChanged(post: PostEntity) {
    if (post.data.status === 'draft')
      return this.publishPostRemoved(post.data.id);
    return this.rabbitPublisher.publish(NotificationEvent.PostPublished, {
      id: post.data.id,
      title: this.getTitle(post.data).slice(0, 1000),
      publishedAt: post.data.publishedAt,
    });
  }

  publishPostRemoved(id: string) {
    return this.rabbitPublisher.publish(NotificationEvent.PostRemoved, { id });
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
