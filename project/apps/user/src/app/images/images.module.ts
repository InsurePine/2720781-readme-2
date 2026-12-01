import { Module } from '@nestjs/common';
import { ImageStorageModule } from '@project/shared-core';
import { ImagesController } from './images.controller';

@Module({ imports: [ImageStorageModule], controllers: [ImagesController] })
export class ImagesModule {}
