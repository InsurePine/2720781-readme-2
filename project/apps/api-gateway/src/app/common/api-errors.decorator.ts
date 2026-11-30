import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiGatewayTimeoutResponse,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';

export function describeApiErrors() {
  return applyDecorators(
    ApiBadRequestResponse({
      description: 'Некорректные параметры или тело запроса.',
    }),
    ApiServiceUnavailableResponse({
      description: 'Один из сервисов приложения недоступен.',
    }),
    ApiGatewayTimeoutResponse({
      description: 'Истекло время ожидания ответа сервиса.',
    }),
  );
}
