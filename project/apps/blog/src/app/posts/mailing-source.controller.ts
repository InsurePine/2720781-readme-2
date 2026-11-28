import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  handleRabbitEvent,
  NotificationEvent,
  parseBrokerMessage,
  PostsSnapshotRequest,
} from '@project/shared-core';
import { BlogMailingService } from './blog-mailing.service';

@Controller()
export class MailingSourceController {
  constructor(private readonly blogMailingService: BlogMailingService) {}

  @EventPattern(NotificationEvent.PostsRequest)
  snapshot(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.blogMailingService.publishPublicationsPage(
        parseBrokerMessage(PostsSnapshotRequest, payload),
      ),
    );
  }
}
