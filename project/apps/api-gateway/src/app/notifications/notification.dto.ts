import { ApiProperty } from '@nestjs/swagger';

export class MailingResponseDto {
  @ApiProperty({ type: 'integer', minimum: 0 })
  recipientCount!: number;
  @ApiProperty({ type: 'integer', minimum: 0 })
  publicationCount!: number;
  @ApiProperty({ type: 'integer', minimum: 0 })
  sentCount!: number;
  @ApiProperty({ type: 'integer', minimum: 0 })
  failedCount!: number;
}
