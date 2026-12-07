import { IsOptional, IsString, MaxLength } from 'class-validator';

export class DeleteCandidateAccountDto {
  @IsOptional()
  @IsString({ message: 'Mật khẩu xác nhận phải là chuỗi ký tự.' })
  @MaxLength(100)
  password?: string;

  @IsOptional()
  @IsString({ message: 'Cụm xác nhận phải là chuỗi ký tự.' })
  @MaxLength(50)
  confirmPhrase?: string;

  @IsOptional()
  @IsString({ message: 'Lý do xóa tài khoản phải là chuỗi ký tự.' })
  @MaxLength(300, { message: 'Lý do tối đa 300 ký tự.' })
  reason?: string;
}
