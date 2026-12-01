import { Injectable, StreamableFile } from '@nestjs/common';
import type { ImageFile, ImageResponseDto } from '@project/shared-core';
import { ServiceClient, ServiceName } from '../clients/service-client';

@Injectable()
export class ImagesService {
  constructor(private readonly serviceClient: ServiceClient) {}

  upload(service: ServiceName, file: ImageFile, authorization?: string) {
    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      'image',
    );
    return this.serviceClient.request<ImageResponseDto>(service, '/images', {
      method: 'POST',
      data: form,
      authorization,
    });
  }

  async get(service: ServiceName, name: string) {
    const content = await this.serviceClient.request<Buffer>(
      service,
      `/images/${encodeURIComponent(name)}`,
      { responseType: 'arraybuffer' },
    );
    return new StreamableFile(content, {
      type: name.endsWith('.png') ? 'image/png' : 'image/jpeg',
      disposition: 'inline',
    });
  }
}
