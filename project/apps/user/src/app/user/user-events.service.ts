import { Injectable } from '@nestjs/common';
import { NotificationEvent, RabbitPublisher } from '@project/shared-core';
import type { UserEntity } from './user.entity';

@Injectable()
export class UserEventsService {
  constructor(private readonly rabbitPublisher: RabbitPublisher) {}

  publishUserCreated(user: UserEntity) {
    return this.rabbitPublisher.publish(NotificationEvent.UserCreated, {
      id: user.id,
      email: user.email,
    });
  }
}
