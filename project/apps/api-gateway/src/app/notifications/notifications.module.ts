import { Module } from '@nestjs/common';
import { AuthModule } from '@project/shared-core';
import { ClientsModule } from '../clients/clients.module';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [AuthModule, ClientsModule],
  controllers: [NotificationsController],
})
export class NotificationsModule {}
