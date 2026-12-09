import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class SuspendCompanyDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập lý do đình chỉ doanh nghiệp.' })
  @MaxLength(500)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : ''))
  reason: string;
}

export class UnsuspendCompanyDto {
  @IsOptional()
  @IsIn(['DA_XAC_THUC', 'CHO_XAC_THUC'])
  restoreStatus?: 'DA_XAC_THUC' | 'CHO_XAC_THUC';
}
