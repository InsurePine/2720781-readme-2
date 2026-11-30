import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule, RabbitModule } from '@project/shared-core';
import { UserController } from './user.controller';
import { UserModel, UserSchema } from './user.model';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';
import { UserEventsService } from './user-events.service';

@Module({
  imports: [
    AuthModule,
    RabbitModule,
    MongooseModule.forFeature([{ name: UserModel.name, schema: UserSchema }]),
  ],
  controllers: [UserController],
  providers: [UserRepository, UserService, UserEventsService],
  exports: [UserRepository, UserEventsService],
})
export class UserModule {}
