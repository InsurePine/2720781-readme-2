import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  handleRabbitEvent,
  NotificationEvent,
  parseBrokerMessage,
  UsersSnapshotRequest,
} from '@project/shared-core';
import { UserMailingService } from './user-mailing.service';

@Controller()
export class MailingSourceController {
  constructor(private readonly userMailingService: UserMailingService) {}

  @EventPattern(NotificationEvent.UsersRequest)
  snapshot(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.userMailingService.publishRecipientsPage(
        parseBrokerMessage(UsersSnapshotRequest, payload),
      ),
    );
  }
}
