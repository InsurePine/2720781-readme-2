import {
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UploadedFile,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import {
  acceptImageUpload,
  ImageFilePipe,
  ImageResponseDto,
  MAX_AVATAR_SIZE,
  MAX_POST_IMAGE_SIZE,
} from '@project/shared-core';
import type { ImageFile } from '@project/shared-core';
import { ServiceName } from '../clients/service-client';
import { requireAuthentication } from '../common/require-authentication.decorator';
import { ImagesService } from './images.service';

@Controller('images')
@ApiTags('images')
export class ImagesController {
  constructor(private readonly imagesService: ImagesService) {}

  @Post('avatars')
  @acceptImageUpload(MAX_AVATAR_SIZE)
  @ApiOperation({
    summary: 'Загрузить аватар до 500 КБ; результат передать в avatarUrl',
  })
  @ApiCreatedResponse({ type: ImageResponseDto })
  uploadAvatar(
    @UploadedFile(new ImageFilePipe(MAX_AVATAR_SIZE)) file: ImageFile,
  ) {
    return this.imagesService.upload(ServiceName.User, file);
  }

  @Post('posts')
  @requireAuthentication()
  @acceptImageUpload(MAX_POST_IMAGE_SIZE)
  @ApiOperation({
    summary: 'Загрузить фотографию до 1 МБ; результат передать в imageUrl',
  })
  @ApiCreatedResponse({ type: ImageResponseDto })
  uploadPostImage(
    @UploadedFile(new ImageFilePipe(MAX_POST_IMAGE_SIZE)) file: ImageFile,
    @Headers('authorization') authorization: string,
  ) {
    return this.imagesService.upload(ServiceName.Blog, file, authorization);
  }

  @Get('avatars/:name')
  @ApiProduces('image/jpeg', 'image/png')
  getAvatar(@Param('name') name: string) {
    return this.imagesService.get(ServiceName.User, name);
  }

  @Get('posts/:name')
  @ApiProduces('image/jpeg', 'image/png')
  getPostImage(@Param('name') name: string) {
    return this.imagesService.get(ServiceName.Blog, name);
  }
}
