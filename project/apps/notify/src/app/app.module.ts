import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule, RabbitModule } from '@project/shared-core';
import {
  MailingPost,
  MailingPostSchema,
  Subscriber,
  SubscriberSchema,
} from './mailing.model';
import { MailingRepository } from './mailing.repository';
import { MailingService } from './mailing.service';
import { MailingController } from './mailing.controller';
import { NotificationMailer } from './notification.mailer';
import { validateEnvironment } from './notify.config';
import { NotifyTriggerGuard } from './notify-trigger.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/notify/.env',
      validate: validateEnvironment,
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGO_URI'),
      }),
    }),
    MongooseModule.forFeature([
      { name: Subscriber.name, schema: SubscriberSchema },
      { name: MailingPost.name, schema: MailingPostSchema },
    ]),
    RabbitModule,
    AuthModule,
  ],
  controllers: [MailingController],
  providers: [
    MailingRepository,
    MailingService,
    NotificationMailer,
    NotifyTriggerGuard,
  ],
})
export class AppModule {}
