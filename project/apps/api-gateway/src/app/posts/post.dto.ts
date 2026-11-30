import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import type {
  PostStatus,
  PostType,
} from '@project/shared-types' with { 'resolution-mode': 'import' };
import { PageQueryDto, PageResponseDto } from '../common/page.dto';
import { AuthorDto } from '../users/user.dto';

const POST_TYPES: PostType[] = ['video', 'text', 'quote', 'photo', 'link'];
const POST_STATUSES: PostStatus[] = ['published', 'draft'];
const POST_SORTS = ['date', 'likes', 'comments'];

export class PostQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 25,
    default: 25,
  })
  limit?: number;
  @ApiPropertyOptional({ description: 'Идентификатор автора.' })
  authorId?: string;
  @ApiPropertyOptional({ enum: POST_TYPES })
  type?: PostType;
  @ApiPropertyOptional({ minLength: 3, maxLength: 10 })
  tag?: string;
  @ApiPropertyOptional({
    enum: POST_SORTS,
    default: 'date',
    description: 'Сортировка по убыванию.',
  })
  sort?: string;
}

export class SearchPostQueryDto extends PageQueryDto {
  @ApiProperty({ minLength: 1, description: 'Слова из заголовка.' })
  query!: string;
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 20,
    default: 20,
  })
  limit?: number;
}

export class CreatePostDto {
  @ApiProperty({ enum: POST_TYPES })
  type!: PostType;
  @ApiPropertyOptional({
    minLength: 20,
    maxLength: 50,
    description: 'Обязательно для text и video.',
  })
  title?: string;
  @ApiPropertyOptional({
    format: 'uri',
    description: 'Обязательная ссылка на YouTube для video.',
  })
  videoUrl?: string;
  @ApiPropertyOptional({
    minLength: 50,
    maxLength: 255,
    description: 'Обязательно для text.',
  })
  announcement?: string;
  @ApiPropertyOptional({
    minLength: 100,
    maxLength: 1024,
    description: 'Обязательно для text.',
  })
  text?: string;
  @ApiPropertyOptional({
    minLength: 20,
    maxLength: 300,
    description: 'Обязательно для quote.',
  })
  quote?: string;
  @ApiPropertyOptional({
    minLength: 3,
    maxLength: 50,
    description: 'Обязательно для quote.',
  })
  quoteAuthor?: string;
  @ApiPropertyOptional({
    format: 'uri',
    description: 'Обязательная ссылка на изображение для photo.',
  })
  imageUrl?: string;
  @ApiPropertyOptional({ format: 'uri', description: 'Обязательно для link.' })
  url?: string;
  @ApiPropertyOptional({ maxLength: 300 })
  description?: string;
  @ApiPropertyOptional({
    type: [String],
    maxItems: 8,
    description: 'Каждый тег: одно слово из 3–10 символов, начинается с буквы.',
  })
  tags?: string[];
}

export class UpdatePostDto extends PartialType(
  OmitType(CreatePostDto, ['type'] as const),
) {
  @ApiPropertyOptional({ enum: POST_STATUSES })
  status?: PostStatus;
  @ApiPropertyOptional({ format: 'date-time' })
  publishedAt?: string;
}

export class PostResponseDto extends CreatePostDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
  @ApiProperty()
  authorId!: string;
  @ApiProperty({ enum: POST_STATUSES })
  status!: PostStatus;
  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
  @ApiProperty({ format: 'date-time' })
  publishedAt!: string;
  @ApiProperty()
  isRepost!: boolean;
  @ApiPropertyOptional({ format: 'uuid' })
  originalPostId?: string;
  @ApiPropertyOptional()
  originalAuthorId?: string;
}

export class PostDetailsDto extends PostResponseDto {
  @ApiProperty({ type: 'integer', minimum: 0 })
  likesCount!: number;
  @ApiProperty({ type: 'integer', minimum: 0 })
  commentsCount!: number;
  @ApiProperty({
    type: AuthorDto,
    nullable: true,
    description: 'null, если автора уже нет в сервисе User.',
  })
  author!: AuthorDto | null;
}

export class PostPageDto extends PageResponseDto {
  @ApiProperty({ type: [PostDetailsDto] })
  items!: PostDetailsDto[];
}
