import { Module } from '@nestjs/common';
import { AuthModule } from '@project/shared-core';
import { ClientsModule } from '../clients/clients.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [AuthModule, ClientsModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
