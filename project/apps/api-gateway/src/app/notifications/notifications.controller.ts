import {
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ServiceClient, ServiceName } from '../clients/service-client';
import { describeApiErrors } from '../common/api-errors.decorator';
import { requireAuthentication } from '../common/require-authentication.decorator';
import { MailingResponseDto } from './notification.dto';

@Controller('notifications')
@ApiTags('notifications')
@describeApiErrors()
export class NotificationsController {
  constructor(private readonly serviceClient: ServiceClient) {}

  @Post('send')
  @HttpCode(HttpStatus.OK)
  @requireAuthentication()
  @ApiOperation({
    summary: 'Запустить общую рассылку новых публикаций',
    description:
      'Дожидается попыток отправки писем в Notify и возвращает счётчики.',
  })
  @ApiOkResponse({ type: MailingResponseDto })
  @ApiConflictResponse({ description: 'Рассылка уже выполняется.' })
  send(@Headers('authorization') authorization: string) {
    return this.serviceClient.request<MailingResponseDto>(
      ServiceName.Notify,
      '/notifications/send',
      { method: 'POST', authorization },
    );
  }
}
