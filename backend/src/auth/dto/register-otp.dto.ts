import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class VerifyCandidateOtpDto {
  @IsNotEmpty({ message: 'Vui lòng cung cấp email.' })
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  @MaxLength(100, { message: 'Email không được vượt quá 100 ký tự.' })
  email: string;

  @IsNotEmpty({ message: 'Vui lòng nhập mã OTP 6 chữ số.' })
  @IsString({ message: 'Mã OTP phải là chuỗi ký tự.' })
  @Matches(/^\d{6}$/, { message: 'Mã OTP phải gồm đúng 6 chữ số.' })
  otp: string;
}

export class ResendRegistrationOtpDto {
  @IsNotEmpty({ message: 'Vui lòng cung cấp email.' })
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  @MaxLength(100, { message: 'Email không được vượt quá 100 ký tự.' })
  email: string;

  @IsNotEmpty({ message: 'Thiếu vai trò đăng ký.' })
  @IsIn(['UNGVIEN', 'NHATUYENDUNG'], {
    message: 'Vai trò đăng ký không hợp lệ.',
  })
  role: 'UNGVIEN' | 'NHATUYENDUNG';
}

export class RequestEmployerOtpDto {
  @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ email công ty.' })
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  @MaxLength(100, { message: 'Email không được vượt quá 100 ký tự.' })
  email: string;

  @IsNotEmpty({ message: 'Vui lòng nhập họ và tên người đại diện.' })
  @IsString({ message: 'Họ tên người đại diện phải là chuỗi ký tự.' })
  @MaxLength(100, { message: 'Họ tên người đại diện tối đa 100 ký tự.' })
  employerName: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  websiteTrap?: string;
}

export class VerifyEmployerOtpDto {
  @IsNotEmpty({ message: 'Vui lòng cung cấp email.' })
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  @MaxLength(100, { message: 'Email không được vượt quá 100 ký tự.' })
  email: string;

  @IsNotEmpty({ message: 'Vui lòng nhập mã OTP 6 chữ số.' })
  @IsString({ message: 'Mã OTP phải là chuỗi ký tự.' })
  @Matches(/^\d{6}$/, { message: 'Mã OTP phải gồm đúng 6 chữ số.' })
  otp: string;
}
