import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ModerateCompanyPostDto {
  @IsIn(['HIDE', 'SHOW'])
  action: 'HIDE' | 'SHOW';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : undefined,
  )
  reason?: string;
}
