import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AnonymousOnlyGuard } from '@project/shared-core';
import type {
  TokenPair,
  User,
} from '@project/shared-types' with { 'resolution-mode': 'import' };
import { ServiceClient, ServiceName } from '../clients/service-client';
import { describeApiErrors } from '../common/api-errors.decorator';
import { requireAuthentication } from '../common/require-authentication.decorator';
import { UserResponseDto } from '../users/user.dto';
import {
  ChangePasswordDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  TokenPairDto,
} from './authentication.dto';

const AUTHENTICATION_ERROR_DESCRIPTION = 'Неверные данные входа или токен.';

@Controller('auth')
@ApiTags('auth')
@describeApiErrors()
@ApiUnauthorizedResponse({ description: AUTHENTICATION_ERROR_DESCRIPTION })
export class AuthenticationController {
  constructor(private readonly serviceClient: ServiceClient) {}

  @Post('register')
  @UseGuards(AnonymousOnlyGuard)
  @ApiOperation({ summary: 'Зарегистрироваться' })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiConflictResponse({ description: 'Email уже зарегистрирован.' })
  @ApiForbiddenResponse({
    description: 'Регистрация доступна только анонимным клиентам.',
  })
  register(
    @Body() input: RegisterDto,
    @Headers('authorization') authorization?: string,
  ) {
    return this.serviceClient.request<User>(
      ServiceName.User,
      '/auth/register',
      { method: 'POST', data: input, authorization },
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Войти' })
  @ApiOkResponse({ type: TokenPairDto })
  login(@Body() input: LoginDto) {
    return this.serviceClient.request<TokenPair>(
      ServiceName.User,
      '/auth/login',
      { method: 'POST', data: input },
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Обновить пару токенов' })
  @ApiOkResponse({ type: TokenPairDto })
  refresh(@Body() input: RefreshTokenDto) {
    return this.serviceClient.request<TokenPair>(
      ServiceName.User,
      '/auth/refresh',
      { method: 'POST', data: input },
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @requireAuthentication(AUTHENTICATION_ERROR_DESCRIPTION)
  @ApiOperation({ summary: 'Выйти и отозвать refresh token' })
  @ApiNoContentResponse()
  logout(@Headers('authorization') authorization: string) {
    return this.serviceClient.request<void>(ServiceName.User, '/auth/logout', {
      method: 'POST',
      authorization,
    });
  }

  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @requireAuthentication(AUTHENTICATION_ERROR_DESCRIPTION)
  @ApiOperation({ summary: 'Изменить пароль' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'Пользователь не найден.' })
  changePassword(
    @Body() input: ChangePasswordDto,
    @Headers('authorization') authorization: string,
  ) {
    return this.serviceClient.request<void>(
      ServiceName.User,
      '/auth/change-password',
      { method: 'POST', data: input, authorization },
    );
  }
}
