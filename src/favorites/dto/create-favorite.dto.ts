import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateFavoriteDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  propertyId: string;

  @ApiPropertyOptional({ example: 'Dream Home' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  tag?: string;
}