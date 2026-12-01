import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import {
  handleRabbitEvent,
  NotificationEvent,
  parseBrokerMessage,
  PostRemovedEvent,
} from '@project/shared-core';
import { ReactionsService } from './reactions.service';

@Controller()
export class PostEventsController {
  constructor(private readonly reactionsService: ReactionsService) {}

  @EventPattern(NotificationEvent.PostDeleted)
  postDeleted(@Payload() payload: unknown, @Ctx() context: RmqContext) {
    return handleRabbitEvent(context, () =>
      this.reactionsService.removeForPost(
        parseBrokerMessage(PostRemovedEvent, payload).id,
      ),
    );
  }
}
