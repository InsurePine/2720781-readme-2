import { Module } from '@nestjs/common';
import { AuthModule, ImageStorageModule } from '@project/shared-core';
import { ImagesController } from './images.controller';

@Module({
  imports: [AuthModule, ImageStorageModule],
  controllers: [ImagesController],
})
export class ImagesModule {}
