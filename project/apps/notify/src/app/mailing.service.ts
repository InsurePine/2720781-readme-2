import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  PostPublishedEvent,
  UserCreatedEvent,
} from '@project/shared-core';
import type { MailingPost, Subscriber } from './mailing.model';
import { formatMailing } from './mailing-message';
import { MailingRepository } from './mailing.repository';
import { NotificationMailer } from './notification.mailer';

@Injectable()
export class MailingService {
  private readonly logger = new Logger(MailingService.name);
  private sending = false;

  constructor(
    private readonly mailingRepository: MailingRepository,
    private readonly notificationMailer: NotificationMailer,
    private readonly configService: ConfigService,
  ) {}

  saveSubscriber(event: UserCreatedEvent) {
    return this.mailingRepository.saveSubscriber(event);
  }

  savePublication(event: PostPublishedEvent) {
    return this.mailingRepository.savePublication(event);
  }

  removePublication(id: string) {
    return this.mailingRepository.removePublication(id);
  }

  async sendMailing() {
    if (this.sending) {
      throw new ConflictException('Рассылка уже выполняется');
    }
    this.sending = true;
    try {
      const [subscribers, posts] = await Promise.all([
        this.mailingRepository.findSubscribers(),
        this.mailingRepository.findPendingPosts(),
      ]);
      const counts = {
        recipientCount: subscribers.length,
        publicationCount: posts.length,
      };
      if (!subscribers.length || !posts.length) {
        return { ...counts, sentCount: 0, failedCount: 0 };
      }
      const delivery = await this.deliverToSubscribers(subscribers, posts);
      if (!delivery.failedCount) {
        await this.mailingRepository.markPostsSent(
          posts.map((post) => post._id),
        );
      }
      return { ...counts, ...delivery };
    } finally {
      this.sending = false;
    }
  }

  private async deliverToSubscribers(
    subscribers: Subscriber[],
    posts: MailingPost[],
  ) {
    let sentCount = 0;
    let failedCount = 0;
    for (const subscriber of subscribers) {
      const delivered = new Set(subscriber.deliveredPostIds);
      const newPosts = posts.filter((post) => !delivered.has(post._id));
      if (!newPosts.length) {
        continue;
      }
      try {
        const content = formatMailing(
          newPosts,
          this.configService.getOrThrow<string>('BLOG_PUBLIC_URL'),
        );
        await this.notificationMailer.send(subscriber.email, content);
        await this.mailingRepository.recordDelivery(
          subscriber._id,
          newPosts.map((post) => post._id),
        );
        sentCount++;
      } catch {
        failedCount++;
        this.logger.warn(
          `Не удалось отправить письмо пользователю ${subscriber._id}`,
        );
      }
    }
    return { sentCount, failedCount };
  }
}
