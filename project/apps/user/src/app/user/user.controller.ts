import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUserId,
  JwtAuthGuard,
  MongoIdValidationPipe,
} from '@project/shared-core';
import {
  ApiNotFoundResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserExceptionFilter } from './user-exception.filter';
import { UserProfileDto } from './user-response.dto';
import { UserService } from './user.service';

@ApiTags('users')
@UseFilters(UserExceptionFilter)
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Получить профиль пользователя' })
  @ApiParam({ name: 'id', example: '507f1f77bcf86cd799439011' })
  @ApiOkResponse({ type: UserProfileDto })
  @ApiNotFoundResponse({ description: 'Пользователь не найден.' })
  @ApiBadRequestResponse({ description: 'Некорректный MongoDB ID.' })
  getUser(@Param('id', MongoIdValidationPipe) id: string) {
    return this.userService.getProfile(id);
  }

  @Put(':id/subscription')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Подписаться на пользователя',
    description: 'Повторный запрос не создаёт дубликат подписки.',
  })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({
    description: 'Некорректный ID или подписка на себя.',
  })
  @ApiNotFoundResponse({ description: 'Пользователь не найден.' })
  @ApiUnauthorizedResponse({ description: 'Необходим access JWT.' })
  subscribe(
    @Param('id', MongoIdValidationPipe) authorId: string,
    @CurrentUserId() subscriberId: string,
  ) {
    return this.userService.subscribe(subscriberId, authorId);
  }

  @Delete(':id/subscription')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Отписаться от пользователя',
    description: 'Повторная отписка также завершается успешно.',
  })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'Некорректный ID пользователя.' })
  @ApiNotFoundResponse({ description: 'Пользователь не найден.' })
  @ApiUnauthorizedResponse({ description: 'Необходим access JWT.' })
  unsubscribe(
    @Param('id', MongoIdValidationPipe) authorId: string,
    @CurrentUserId() subscriberId: string,
  ) {
    return this.userService.unsubscribe(subscriberId, authorId);
  }
}
