import { Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  handleRabbitEvent,
  NotificationEvent,
  parseBrokerMessage,
  PostsSnapshotPage,
  RunMessage,
  UsersSnapshotPage,
} from '@project/shared-core';
import {
  ENQUEUE_EMAIL,
  EmailNotificationDto,
  MailingResponseDto,
} from './notification.dto';
import { NotificationService } from './notification.service';
import { MailingService } from './mailing.service';
import { NotifyTriggerGuard } from './notify-trigger.guard';

@Controller('notifications')
@ApiTags('notifications')
export class MailingController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly mailingService: MailingService,
  ) {}

  @EventPattern(ENQUEUE_EMAIL)
  enqueue(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.notificationService.enqueueEmail(
        parseBrokerMessage(EmailNotificationDto, payload),
      ),
    );
  }

  @EventPattern(NotificationEvent.SendQueued)
  sendQueued(@Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.notificationService.sendDueEmails(),
    );
  }

  @EventPattern(NotificationEvent.UsersPage)
  users(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.mailingService.saveUsersSnapshot(
        parseBrokerMessage(UsersSnapshotPage, payload),
      ),
    );
  }

  @EventPattern(NotificationEvent.PostsPage)
  posts(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.mailingService.savePostsSnapshot(
        parseBrokerMessage(PostsSnapshotPage, payload),
      ),
    );
  }

  @EventPattern(NotificationEvent.Continue)
  proceed(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () => {
      const message = parseBrokerMessage(RunMessage, payload);
      return this.mailingService.continueMailing(message.runId);
    });
  }

  @Post('send')
  @HttpCode(202)
  @UseGuards(NotifyTriggerGuard)
  @ApiBearerAuth('notify-trigger')
  @ApiOperation({
    summary: 'Запустить отправку писем и рассылку новых публикаций',
    description:
      'Готовые отдельные письма отправляются асинхронно независимо от ответов User и Blog. Снимки для общей рассылки запрашиваются через RabbitMQ. Незавершённый запуск продолжается с сохранённого состояния.',
  })
  @ApiAcceptedResponse({ type: MailingResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Отсутствует или неверен access JWT либо служебный токен.',
  })
  @ApiServiceUnavailableResponse({
    description:
      'Не удалось опубликовать запросы; повторный вызов продолжит запуск.',
  })
  sendScheduled() {
    return this.mailingService.startOrResumeMailing();
  }
}
