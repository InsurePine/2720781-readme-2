import { Module } from '@nestjs/common';
import { AuthModule } from '@project/shared-core';
import { ClientsModule } from '../clients/clients.module';
import { UsersModule } from '../users/users.module';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

@Module({
  imports: [AuthModule, ClientsModule, UsersModule],
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
