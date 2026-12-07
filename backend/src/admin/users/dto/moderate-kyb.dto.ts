import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ModerateKybDto {
  @IsNotEmpty({ message: 'Vui lòng chọn hành động duyệt KYB.' })
  @IsIn(['APPROVE', 'REJECT'], {
    message: 'Hành động KYB chỉ gồm APPROVE hoặc REJECT.',
  })
  action: 'APPROVE' | 'REJECT';

  @IsOptional()
  @IsString({ message: 'Lý do từ chối phải là chuỗi ký tự.' })
  @MaxLength(500, { message: 'Lý do từ chối tối đa 500 ký tự.' })
  reason?: string;
}
