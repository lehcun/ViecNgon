import { IsOptional, IsString, MaxLength } from 'class-validator';

export class WithdrawApplicationDto {
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Lý do rút đơn tối đa 500 ký tự' })
  reason?: string;
}
