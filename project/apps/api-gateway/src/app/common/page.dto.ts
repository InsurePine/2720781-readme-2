import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class PageQueryDto {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  page?: number;
}

export class PageResponseDto {
  @ApiProperty({ type: 'integer', minimum: 1 })
  page!: number;
  @ApiProperty({ type: 'integer', minimum: 1 })
  limit!: number;
  @ApiProperty({ type: 'integer', minimum: 0 })
  total!: number;
  @ApiProperty({ type: 'integer', minimum: 0 })
  totalPages!: number;
}
