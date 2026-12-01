import {
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export enum ServiceName {
  User = 'User',
  Blog = 'Blog',
  Comment = 'Comment',
  Notify = 'Notify',
}

interface ServiceRequest {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  params?: object;
  data?: unknown;
  responseType?: 'arraybuffer';
  authorization?: string;
}

@Injectable()
export class ServiceClient {
  private readonly addresses: Record<ServiceName, string>;
  private readonly timeout: number;
  private readonly notificationTimeout: number;

  constructor(configService: ConfigService) {
    this.addresses = {
      User: configService.getOrThrow<string>('USER_SERVICE_URL'),
      Blog: configService.getOrThrow<string>('BLOG_SERVICE_URL'),
      Comment: configService.getOrThrow<string>('COMMENT_SERVICE_URL'),
      Notify: configService.getOrThrow<string>('NOTIFY_SERVICE_URL'),
    };
    this.timeout = configService.getOrThrow<number>('HTTP_TIMEOUT_MS');
    this.notificationTimeout = configService.getOrThrow<number>(
      'NOTIFY_HTTP_TIMEOUT_MS',
    );
  }

  async request<T>(
    service: ServiceName,
    resource: string,
    options: ServiceRequest = {},
  ): Promise<T> {
    try {
      const response = await axios.request<T>({
        baseURL: this.addresses[service],
        url: resource,
        method: options.method,
        params: options.params,
        data: options.data,
        responseType: options.responseType,
        headers: options.authorization
          ? { Authorization: options.authorization }
          : undefined,
        timeout:
          service === ServiceName.Notify
            ? this.notificationTimeout
            : this.timeout,
        maxRedirects: 0,
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError<string | Record<string, unknown>>(error)) {
        const response = error.response;
        if (
          response &&
          response.status >= HttpStatus.BAD_REQUEST &&
          response.status < HttpStatus.INTERNAL_SERVER_ERROR
        ) {
          throw new HttpException(
            this.readErrorResponse(response.data),
            response.status,
          );
        }
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
          throw new GatewayTimeoutException(
            `Сервис ${service} не ответил вовремя`,
          );
        }
      }
      throw new ServiceUnavailableException(`Сервис ${service} недоступен`);
    }
  }

  private readErrorResponse(data: string | Record<string, unknown> | Buffer) {
    if (!Buffer.isBuffer(data)) {
      return data;
    }
    const text = data.toString('utf8');
    try {
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      return text;
    }
  }
}
