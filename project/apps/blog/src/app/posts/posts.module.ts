import { Module } from '@nestjs/common';
import { AuthModule, RabbitModule } from '@project/shared-core';
import { ReactionsClient } from '../clients/reactions.client';
import { PostRepository } from './post.repository';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { PostEventsService } from './post-events.service';

@Module({
  imports: [AuthModule, RabbitModule],
  controllers: [PostsController],
  providers: [PostsService, PostRepository, ReactionsClient, PostEventsService],
})
export class PostsModule {}
