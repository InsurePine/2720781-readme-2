import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import type { EmailNotificationDto } from './notification.dto';
import { NotificationMailer } from './notification.mailer';
import { NotificationRepository } from './notification.repository';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly notificationMailer: NotificationMailer,
    private readonly configService: ConfigService,
  ) {}

  enqueueEmail(task: EmailNotificationDto) {
    return this.notificationRepository.enqueue(task);
  }

  async sendDueEmails(mailingId?: string, renewLock?: () => Promise<void>) {
    const dueBefore = new Date();
    let sentCount = 0;
    let afterId: string | undefined;
    while (true) {
      const ids = await this.notificationRepository.findDueIds(
        dueBefore,
        this.configService.getOrThrow<number>('NOTIFY_BATCH_SIZE'),
        mailingId,
        afterId,
      );
      if (!ids.length) return sentCount;
      for (const id of ids) {
        afterId = id;
        await renewLock?.();
        sentCount += await this.deliverEmail(id);
      }
    }
  }

  private async deliverEmail(id: string) {
    const leaseToken = randomUUID();
    const task = await this.notificationRepository.claim(
      id,
      new Date(),
      this.configService.getOrThrow<number>('NOTIFY_LEASE_MS'),
      leaseToken,
    );
    if (!task) return 0;
    try {
      await this.notificationMailer.send(task);
    } catch {
      await this.notificationRepository.release(
        id,
        leaseToken,
        'SMTP_DELIVERY_FAILED',
      );
      this.logger.warn(`Не удалось отправить уведомление ${id}`);
      return 0;
    }
    await this.notificationRepository.markSent(id, leaseToken);
    return 1;
  }
}
