import {
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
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
  JwtAuthGuard,
  MAX_POST_IMAGE_SIZE,
} from '@project/shared-core';
import type { ImageFile } from '@project/shared-core';

@Controller('images')
@ApiTags('images')
export class ImagesController {
  constructor(private readonly imageStorageService: ImageStorageService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @acceptImageUpload(MAX_POST_IMAGE_SIZE)
  @ApiOperation({ summary: 'Загрузить фотографию JPEG/PNG до 1 МБ' })
  @ApiCreatedResponse({ type: ImageResponseDto })
  upload(
    @UploadedFile(new ImageFilePipe(MAX_POST_IMAGE_SIZE)) file: ImageFile,
  ) {
    return this.imageStorageService.save(file);
  }

  @Get(':name')
  @ApiProduces('image/jpeg', 'image/png')
  get(@Param('name') name: string) {
    return this.imageStorageService.get(name);
  }
}
