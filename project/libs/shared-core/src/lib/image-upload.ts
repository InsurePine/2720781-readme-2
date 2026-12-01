import {
  ApiBody,
  ApiBadRequestResponse,
  ApiConsumes,
  ApiPayloadTooLargeResponse,
  ApiProperty,
} from '@nestjs/swagger';
import {
  applyDecorators,
  FileValidator,
  MaxFileSizeValidator,
  ParseFilePipe,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import sharp from 'sharp';

export const MAX_AVATAR_SIZE = 500 * 1024;
export const MAX_POST_IMAGE_SIZE = 1024 * 1024;

export interface ImageFile {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

export class ImageResponseDto {
  @ApiProperty({
    format: 'uri',
    description: 'Ссылка на сохранённое изображение.',
  })
  url!: string;
}

class ImageContentValidator extends FileValidator {
  async isValid(file: ImageFile) {
    try {
      const image = sharp(file.buffer);
      const metadata = await image.metadata();
      if (metadata.format !== 'jpeg' && metadata.format !== 'png') {
        return false;
      }
      await image.toBuffer();
      file.mimetype = metadata.format === 'png' ? 'image/png' : 'image/jpeg';
      return true;
    } catch {
      return false;
    }
  }

  buildErrorMessage() {
    return 'Загрузите корректное изображение JPEG или PNG';
  }
}

export class ImageFilePipe extends ParseFilePipe {
  constructor(maxSize: number) {
    super({
      validators: [
        new MaxFileSizeValidator({ maxSize: maxSize + 1 }),
        new ImageContentValidator({}),
      ],
    });
  }
}

export function acceptImageUpload(maxSize: number) {
  return applyDecorators(
    UseInterceptors(
      FileInterceptor('file', { limits: { fileSize: maxSize, files: 1 } }),
    ),
    ApiConsumes('multipart/form-data'),
    ApiBadRequestResponse({
      description: 'Требуется корректный файл JPEG или PNG.',
    }),
    ApiBody({
      schema: {
        type: 'object',
        required: ['file'],
        properties: { file: { type: 'string', format: 'binary' } },
      },
    }),
    ApiPayloadTooLargeResponse({
      description: `Максимальный размер файла: ${maxSize} байт.`,
    }),
  );
}
