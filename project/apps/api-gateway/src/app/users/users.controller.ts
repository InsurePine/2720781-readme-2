import {
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Put,
} from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUserId, MongoIdValidationPipe } from '@project/shared-core';
import { ServiceClient, ServiceName } from '../clients/service-client';
import { describeApiErrors } from '../common/api-errors.decorator';
import { requireAuthentication } from '../common/require-authentication.decorator';
import { UserDetailsDto } from './user.dto';
import { UsersService } from './users.service';

@Controller('users')
@ApiTags('users')
@describeApiErrors()
@ApiNotFoundResponse({ description: 'Пользователь не найден.' })
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly serviceClient: ServiceClient,
  ) {}

  @Get('me')
  @requireAuthentication()
  @ApiOperation({ summary: 'Получить свой профиль' })
  @ApiOkResponse({ type: UserDetailsDto })
  getCurrent(@CurrentUserId() identifier: string) {
    return this.usersService.getProfile(identifier);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Получить профиль, количество публикаций и подписчиков',
  })
  @ApiOkResponse({ type: UserDetailsDto })
  get(@Param('id', MongoIdValidationPipe) identifier: string) {
    return this.usersService.getProfile(identifier);
  }

  @Put(':id/subscription')
  @HttpCode(HttpStatus.NO_CONTENT)
  @requireAuthentication()
  @ApiOperation({
    summary: 'Подписаться на пользователя',
    description:
      'Подписчик определяется по JWT. Повторный запрос не создаёт дубликат.',
  })
  @ApiNoContentResponse()
  subscribe(
    @Param('id', MongoIdValidationPipe) identifier: string,
    @Headers('authorization') authorization: string,
  ) {
    return this.serviceClient.request<void>(
      ServiceName.User,
      `/users/${encodeURIComponent(identifier)}/subscription`,
      { method: 'PUT', authorization },
    );
  }

  @Delete(':id/subscription')
  @HttpCode(HttpStatus.NO_CONTENT)
  @requireAuthentication()
  @ApiOperation({
    summary: 'Отписаться от пользователя',
    description: 'Повторная отписка также завершается успешно.',
  })
  @ApiNoContentResponse()
  unsubscribe(
    @Param('id', MongoIdValidationPipe) identifier: string,
    @Headers('authorization') authorization: string,
  ) {
    return this.serviceClient.request<void>(
      ServiceName.User,
      `/users/${encodeURIComponent(identifier)}/subscription`,
      { method: 'DELETE', authorization },
    );
  }
}
