import { Controller, Get, Param, Post, UploadedFile } from '@nestjs/common';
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
  ImageStorageService,
  MAX_AVATAR_SIZE,
} from '@project/shared-core';
import type { ImageFile } from '@project/shared-core';

@Controller('images')
@ApiTags('images')
export class ImagesController {
  constructor(private readonly imageStorageService: ImageStorageService) {}

  @Post()
  @acceptImageUpload(MAX_AVATAR_SIZE)
  @ApiOperation({
    summary: 'Загрузить аватар JPEG/PNG до 500 КБ перед регистрацией',
  })
  @ApiCreatedResponse({ type: ImageResponseDto })
  upload(@UploadedFile(new ImageFilePipe(MAX_AVATAR_SIZE)) file: ImageFile) {
    return this.imageStorageService.save(file);
  }

  @Get(':name')
  @ApiProduces('image/jpeg', 'image/png')
  get(@Param('name') name: string) {
    return this.imageStorageService.get(name);
  }
}
