import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCompanyKybDto {
  @IsIn(['APPROVE', 'REJECT', 'REVOKE'])
  action: 'APPROVE' | 'REJECT' | 'REVOKE';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : undefined,
  )
  reason?: string;
}
