import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  NotificationEvent,
  PostsSnapshotRequest,
  RabbitPublisher,
} from '@project/shared-core';
import { PostRepository } from './post.repository';

@Injectable()
export class BlogMailingService {
  constructor(
    private readonly postRepository: PostRepository,
    private readonly rabbitPublisher: RabbitPublisher,
    private readonly configService: ConfigService,
  ) {}

  async publishPublicationsPage(request: PostsSnapshotRequest) {
    const page = await this.postRepository.findMailingPublicationsPage(request);
    const items = page.items.map((post) => ({
      id: post.id,
      title: (
        post.title ??
        (post.type === 'quote'
          ? `${post.quote} — ${post.quoteAuthor}`
          : post.type === 'photo'
            ? 'Фотография'
            : post.description || post.url || 'Публикация')
      ).slice(0, 1000),
      publishedAt: post.publishedAt.toISOString(),
    }));
    await this.rabbitPublisher.publish(
      this.configService.getOrThrow<string>('RABBITMQ_QUEUE'),
      NotificationEvent.PostsPage,
      {
        runId: request.runId,
        after: request.after,
        items,
        nextAfter: page.nextAfter,
      },
    );
  }
}
