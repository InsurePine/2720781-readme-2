import {
  Controller,
  HttpCode,
  Post,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  handleRabbitEvent,
  NotificationEvent,
  parseBrokerMessage,
  PostPublishedEvent,
  PostRemovedEvent,
  UserCreatedEvent,
} from '@project/shared-core';
import { MailingResponseDto } from './notification.dto';
import { MailingService } from './mailing.service';
import { NotifyTriggerGuard } from './notify-trigger.guard';

@Controller('notifications')
@ApiTags('notifications')
export class MailingController {
  constructor(private readonly mailingService: MailingService) {}

  @EventPattern(NotificationEvent.UserCreated)
  userCreated(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.mailingService.saveSubscriber(
        parseBrokerMessage(UserCreatedEvent, payload),
      ),
    );
  }

  @EventPattern(NotificationEvent.PostPublished)
  postPublished(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.mailingService.savePublication(
        parseBrokerMessage(PostPublishedEvent, payload),
      ),
    );
  }

  @EventPattern(NotificationEvent.PostRemoved)
  postRemoved(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.mailingService.removePublication(
        parseBrokerMessage(PostRemovedEvent, payload).id,
      ),
    );
  }

  @EventPattern(NotificationEvent.PostDeleted)
  postDeleted(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.mailingService.removePublication(
        parseBrokerMessage(PostRemovedEvent, payload).id,
      ),
    );
  }

  @Post('send')
  @HttpCode(HttpStatus.OK)
  @UseGuards(NotifyTriggerGuard)
  @ApiBearerAuth('notify-trigger')
  @ApiOperation({
    summary: 'Отправить письма о новых публикациях',
    description:
      'Используются данные, заранее полученные через RabbitMQ и сохранённые в Notify.',
  })
  @ApiOkResponse({ type: MailingResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Передайте access JWT или служебный токен.',
  })
  @ApiConflictResponse({ description: 'Рассылка уже выполняется.' })
  sendScheduled() {
    return this.mailingService.sendMailing();
  }
}
