import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class GetEmployerJobsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  status?: string = 'ALL';

  @IsOptional()
  @IsString()
  sortBy?: string = 'newest';

  @IsOptional()
  @IsIn(['mine', 'company'])
  scope?: 'mine' | 'company';

  @IsOptional()
  @IsString()
  ownerHrId?: string;
}
