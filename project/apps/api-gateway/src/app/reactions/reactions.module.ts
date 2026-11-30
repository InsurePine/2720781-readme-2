import { Module } from '@nestjs/common';
import { AuthModule } from '@project/shared-core';
import { ClientsModule } from '../clients/clients.module';
import { UsersModule } from '../users/users.module';
import { ReactionsController } from './reactions.controller';
import { ReactionsService } from './reactions.service';

@Module({
  imports: [AuthModule, ClientsModule, UsersModule],
  controllers: [ReactionsController],
  providers: [ReactionsService],
})
export class ReactionsModule {}
