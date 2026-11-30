import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { TokenPair } from '@project/shared-types' with { 'resolution-mode': 'import' };

export class LoginDto {
  @ApiProperty({ format: 'email', example: 'reader@example.com' })
  email!: string;
  @ApiProperty({
    format: 'password',
    minLength: 6,
    maxLength: 12,
    writeOnly: true,
  })
  password!: string;
}

export class RegisterDto extends LoginDto {
  @ApiProperty({ description: 'Имя и фамилия вместе: от 3 до 50 символов.' })
  firstName!: string;
  @ApiProperty()
  lastName!: string;
  @ApiPropertyOptional({ format: 'uri', description: 'Ссылка на аватар.' })
  avatarUrl?: string;
}

export class RefreshTokenDto {
  @ApiProperty({
    description: 'Refresh JWT из ответа на вход или обновление токенов.',
    writeOnly: true,
  })
  refreshToken!: string;
}

export class ChangePasswordDto {
  @ApiProperty({
    format: 'password',
    minLength: 6,
    maxLength: 12,
    writeOnly: true,
  })
  currentPassword!: string;
  @ApiProperty({
    format: 'password',
    minLength: 6,
    maxLength: 12,
    writeOnly: true,
  })
  newPassword!: string;
}

export class TokenPairDto implements TokenPair {
  @ApiProperty({ description: 'Access JWT.' })
  accessToken!: string;
  @ApiProperty({ description: 'Refresh JWT.' })
  refreshToken!: string;
}
