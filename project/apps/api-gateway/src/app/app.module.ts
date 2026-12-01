import { ImagesModule } from './images/images.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthenticationModule } from './authentication/authentication.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PostsModule } from './posts/posts.module';
import { ReactionsModule } from './reactions/reactions.module';
import { UsersModule } from './users/users.module';
import { validateEnvironment } from './gateway.config';

@Module({
  imports: [
    ImagesModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/api-gateway/.env',
      validate: validateEnvironment,
    }),
    AuthenticationModule,
    UsersModule,
    PostsModule,
    ReactionsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
