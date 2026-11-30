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
  Patch,
  Post,
  Query,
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
} from '@nestjs/swagger';
import { describeApiErrors } from '../common/api-errors.decorator';
import { requireAuthentication } from '../common/require-authentication.decorator';
import {
  CreatePostDto,
  PostDetailsDto,
  PostPageDto,
  PostQueryDto,
  PostResponseDto,
  SearchPostQueryDto,
  UpdatePostDto,
} from './post.dto';
import { PostsService } from './posts.service';

@Controller('posts')
@ApiTags('posts')
@describeApiErrors()
@ApiNotFoundResponse({ description: 'Публикация не найдена.' })
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @ApiOperation({
    summary: 'Получить публикации с данными авторов и счётчиками реакций',
  })
  @ApiOkResponse({ type: PostPageDto })
  find(@Query() query: PostQueryDto) {
    return this.postsService.find(query);
  }

  @Get('search')
  @ApiOperation({ summary: 'Найти публикации по словам из заголовка' })
  @ApiOkResponse({ type: PostPageDto })
  search(@Query() query: SearchPostQueryDto) {
    return this.postsService.search(query);
  }

  @Get('drafts')
  @requireAuthentication()
  @ApiOperation({ summary: 'Получить свои черновики' })
  @ApiOkResponse({ type: PostPageDto })
  findDrafts(
    @Query() query: PostQueryDto,
    @Headers('authorization') authorization: string,
  ) {
    return this.postsService.findDrafts(query, authorization);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить публикацию, автора и счётчики реакций' })
  @ApiOkResponse({ type: PostDetailsDto })
  get(@Param('id', new ParseUUIDPipe({ version: '4' })) identifier: string) {
    return this.postsService.get(identifier);
  }

  @Post()
  @requireAuthentication()
  @ApiOperation({
    summary: 'Создать публикацию',
    description:
      'Обязательные поля зависят от type. Автор определяется по JWT.',
  })
  @ApiCreatedResponse({ type: PostResponseDto })
  create(
    @Body() input: CreatePostDto,
    @Headers('authorization') authorization: string,
  ) {
    return this.postsService.create(input, authorization);
  }

  @Patch(':id')
  @requireAuthentication()
  @ApiOperation({ summary: 'Изменить собственную публикацию' })
  @ApiOkResponse({ type: PostResponseDto })
  @ApiForbiddenResponse({
    description: 'Публикация принадлежит другому пользователю.',
  })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) identifier: string,
    @Body() input: UpdatePostDto,
    @Headers('authorization') authorization: string,
  ) {
    return this.postsService.update(identifier, input, authorization);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @requireAuthentication()
  @ApiOperation({ summary: 'Удалить собственную публикацию' })
  @ApiNoContentResponse()
  @ApiForbiddenResponse({
    description: 'Публикация принадлежит другому пользователю.',
  })
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) identifier: string,
    @Headers('authorization') authorization: string,
  ) {
    return this.postsService.remove(identifier, authorization);
  }

  @Post(':id/reposts')
  @requireAuthentication()
  @ApiOperation({ summary: 'Сделать репост' })
  @ApiCreatedResponse({ type: PostResponseDto })
  @ApiForbiddenResponse({ description: 'Нельзя репостить свою публикацию.' })
  @ApiConflictResponse({ description: 'Публикация уже была репостнута.' })
  repost(
    @Param('id', new ParseUUIDPipe({ version: '4' })) identifier: string,
    @Headers('authorization') authorization: string,
  ) {
    return this.postsService.repost(identifier, authorization);
  }
}
