import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { ImageFile } from './image-upload';

const IMAGE_NAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png)$/;

@Injectable()
export class ImageStorageService {
  private readonly directory: string;
  private readonly publicUrl: string;

  constructor(config: ConfigService) {
    this.directory = resolve(config.getOrThrow<string>('IMAGES_DIRECTORY'));
    this.publicUrl = config
      .getOrThrow<string>('IMAGES_PUBLIC_URL')
      .replace(/\/$/, '');
  }

  async save(file: ImageFile) {
    const extension = file.mimetype === 'image/png' ? 'png' : 'jpg';
    const name = `${randomUUID()}.${extension}`;
    await mkdir(this.directory, { recursive: true });
    await writeFile(resolve(this.directory, name), file.buffer, { flag: 'wx' });
    return { url: `${this.publicUrl}/${name}` };
  }

  async get(name: string) {
    const content = await this.read(name);
    return new StreamableFile(content, {
      type: name.endsWith('.png') ? 'image/png' : 'image/jpeg',
      disposition: 'inline',
    });
  }

  async ensureStoredImage(url: string) {
    if (!url.startsWith(`${this.publicUrl}/`)) {
      throw new BadRequestException('Сначала загрузите изображение через API');
    }
    try {
      await this.read(url.slice(this.publicUrl.length + 1));
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new BadRequestException('Загруженное изображение не найдено');
      }
      throw error;
    }
  }

  private async read(name: string) {
    if (!IMAGE_NAME_PATTERN.test(name)) {
      throw new NotFoundException('Изображение не найдено');
    }
    try {
      return await readFile(resolve(this.directory, name));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException('Изображение не найдено');
      }
      throw error;
    }
  }
}
