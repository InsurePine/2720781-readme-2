import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  User,
  UserDetails,
} from '@project/shared-types' with { 'resolution-mode': 'import' };

export class AuthorDto implements Omit<User, 'registeredAt'> {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  id!: string;
  @ApiProperty({ format: 'email' })
  email!: string;
  @ApiProperty()
  firstName!: string;
  @ApiProperty()
  lastName!: string;
  @ApiPropertyOptional({ format: 'uri' })
  avatarUrl?: string;
}

export class UserResponseDto extends AuthorDto {
  @ApiProperty({ format: 'date-time' })
  registeredAt!: string;
}

export class UserDetailsDto extends UserResponseDto implements UserDetails {
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    description: 'Количество опубликованных постов.',
  })
  postsCount!: number;
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    description: 'Количество подписчиков пользователя.',
  })
  followersCount!: number;
}
