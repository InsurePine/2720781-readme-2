import { DeletedPost, DeletedPostSchema } from './deleted-post.model';
import { PostEventsController } from './post-events.controller';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule, RabbitModule } from '@project/shared-core';
import { BlogClient } from '../clients/blog.client';
import { StatisticsController } from './statistics.controller';
import { CommentModel, CommentSchema } from './comment.model';
import { LikeModel, LikeSchema } from './like.model';
import { ReactionsController } from './reactions.controller';
import { ReactionsRepository } from './reactions.repository';
import { ReactionsService } from './reactions.service';
import { ReactionsCleanupTask } from './reactions-cleanup.task';

@Module({
  imports: [
    AuthModule,
    RabbitModule,
    MongooseModule.forFeature([
      { name: DeletedPost.name, schema: DeletedPostSchema },
      { name: CommentModel.name, schema: CommentSchema },
      { name: LikeModel.name, schema: LikeSchema },
    ]),
  ],
  controllers: [
    ReactionsController,
    StatisticsController,
    PostEventsController,
  ],
  providers: [
    ReactionsService,
    ReactionsRepository,
    BlogClient,
    ReactionsCleanupTask,
  ],
})
export class ReactionsModule {}
