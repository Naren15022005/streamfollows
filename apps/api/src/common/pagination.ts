import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class PageDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit = 20;

  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(10_000)
  offset = 0;

  get range(): [number, number] {
    return [this.offset, this.offset + this.limit - 1];
  }
}
