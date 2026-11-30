import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { MongoIdValidationPipe } from '@project/shared-core';
import { describeApiErrors } from '../common/api-errors.decorator';
import { requireAuthentication } from '../common/require-authentication.decorator';
import {
  CommentPageDto,
  CommentQueryDto,
  CommentResponseDto,
  CreateCommentDto,
  LikeCountDto,
} from './reaction.dto';
import { ReactionsService } from './reactions.service';

@Controller('posts/:postId')
@ApiTags('comments and likes')
@describeApiErrors()
@ApiNotFoundResponse({ description: 'Публикация или комментарий не найдены.' })
export class ReactionsController {
  constructor(private readonly reactionsService: ReactionsService) {}

  @Get('comments')
  @ApiOperation({ summary: 'Получить комментарии с данными авторов' })
  @ApiOkResponse({ type: CommentPageDto })
  findComments(
    @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string,
    @Query() query: CommentQueryDto,
  ) {
    return this.reactionsService.findComments(postId, query);
  }

  @Post('comments')
  @requireAuthentication()
  @ApiOperation({ summary: 'Добавить комментарий' })
  @ApiCreatedResponse({ type: CommentResponseDto })
  createComment(
    @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string,
    @Body() input: CreateCommentDto,
    @Headers('authorization') authorization: string,
  ) {
    return this.reactionsService.createComment(postId, input, authorization);
  }

  @Delete('comments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @requireAuthentication()
  @ApiOperation({ summary: 'Удалить собственный комментарий' })
  @ApiNoContentResponse()
  @ApiForbiddenResponse({
    description: 'Комментарий принадлежит другому пользователю.',
  })
  removeComment(
    @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string,
    @Param('id', MongoIdValidationPipe) commentId: string,
    @Headers('authorization') authorization: string,
  ) {
    return this.reactionsService.removeComment(
      postId,
      commentId,
      authorization,
    );
  }

  @Put('likes')
  @requireAuthentication()
  @ApiOperation({ summary: 'Поставить лайк' })
  @ApiOkResponse({ type: LikeCountDto })
  addLike(
    @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string,
    @Headers('authorization') authorization: string,
  ) {
    return this.reactionsService.addLike(postId, authorization);
  }

  @Delete('likes')
  @requireAuthentication()
  @ApiOperation({ summary: 'Убрать лайк' })
  @ApiOkResponse({ type: LikeCountDto })
  removeLike(
    @Param('postId', new ParseUUIDPipe({ version: '4' })) postId: string,
    @Headers('authorization') authorization: string,
  ) {
    return this.reactionsService.removeLike(postId, authorization);
  }
}
