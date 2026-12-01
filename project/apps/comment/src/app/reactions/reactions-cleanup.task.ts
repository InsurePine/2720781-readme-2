import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ReactionsService } from './reactions.service';

@Injectable()
export class ReactionsCleanupTask {
  constructor(private readonly reactions: ReactionsService) {}

  @Cron(CronExpression.EVERY_HOUR, {
    name: 'cleanup-deleted-post-reactions',
    waitForCompletion: true,
  })
  async cleanup() {
    try {
      await this.reactions.removeDeletedPostReactions();
    } catch (error) {
      Logger.warn(
        error instanceof Error ? error.message : 'Не удалось очистить реакции',
      );
    }
  }
}
