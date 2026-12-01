import { AuthModule } from '@project/shared-core';
import { Module } from '@nestjs/common';
import { ClientsModule } from '../clients/clients.module';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';

@Module({
  imports: [ClientsModule, AuthModule],
  controllers: [ImagesController],
  providers: [ImagesService],
})
export class ImagesModule {}
