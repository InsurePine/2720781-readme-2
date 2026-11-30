import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Comment } from '@project/shared-types' with { 'resolution-mode': 'import' };
import { PageQueryDto, PageResponseDto } from '../common/page.dto';
import { AuthorDto } from '../users/user.dto';

export class CommentQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 50,
    default: 50,
  })
  limit?: number;
}

export class CreateCommentDto {
  @ApiProperty({
    minLength: 10,
    maxLength: 300,
    example: 'Спасибо за интересную публикацию!',
  })
  text!: string;
}

export class CommentResponseDto implements Comment {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  id!: string;
  @ApiProperty({ format: 'uuid' })
  postId!: string;
  @ApiProperty()
  authorId!: string;
  @ApiProperty()
  text!: string;
  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class CommentDetailsDto extends CommentResponseDto {
  @ApiProperty({
    type: AuthorDto,
    nullable: true,
    description: 'null, если автора уже нет в сервисе User.',
  })
  author!: AuthorDto | null;
}

export class CommentPageDto extends PageResponseDto {
  @ApiProperty({ type: [CommentDetailsDto] })
  items!: CommentDetailsDto[];
}

export class LikeCountDto {
  @ApiProperty({ type: 'integer', minimum: 0 })
  likesCount!: number;
}
