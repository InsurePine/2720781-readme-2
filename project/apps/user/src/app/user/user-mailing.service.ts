import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  NotificationEvent,
  RabbitPublisher,
  UsersSnapshotRequest,
} from '@project/shared-core';
import { UserRepository } from './user.repository';

@Injectable()
export class UserMailingService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly rabbitPublisher: RabbitPublisher,
    private readonly configService: ConfigService,
  ) {}

  async publishRecipientsPage(request: UsersSnapshotRequest) {
    const page = await this.userRepository.findMailingRecipientsPage(request);
    await this.rabbitPublisher.publish(
      this.configService.getOrThrow<string>('RABBITMQ_QUEUE'),
      NotificationEvent.UsersPage,
      { runId: request.runId, after: request.after, ...page },
    );
  }
}
