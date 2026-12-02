import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class VerifyEmailDto {
  @IsNotEmpty({ message: 'Thiếu mã xác nhận email.' })
  @IsString({ message: 'Mã xác nhận không hợp lệ.' })
  @MaxLength(256, { message: 'Mã xác nhận không hợp lệ.' })
  token: string;
}

export class ResendVerificationDto {
  @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ email.' })
  @IsEmail({}, { message: 'Email không đúng định dạng.' })
  @MaxLength(100, { message: 'Email không được vượt quá 100 ký tự.' })
  email: string;
}
