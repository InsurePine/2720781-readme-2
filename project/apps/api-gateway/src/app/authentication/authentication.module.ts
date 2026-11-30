import { Module } from '@nestjs/common';
import { AuthModule } from '@project/shared-core';
import { ClientsModule } from '../clients/clients.module';
import { AuthenticationController } from './authentication.controller';

@Module({
  imports: [AuthModule, ClientsModule],
  controllers: [AuthenticationController],
})
export class AuthenticationModule {}
