import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateRecruiterAccountDto {
  @IsNotEmpty({ message: 'Vui lòng nhập họ và tên.' })
  @IsString({ message: 'Họ và tên phải là chuỗi ký tự.' })
  @MaxLength(100, { message: 'Họ và tên tối đa 100 ký tự.' })
  hoTen: string;

  @IsOptional()
  @IsString({ message: 'Chức vụ phải là chuỗi ký tự.' })
  @MaxLength(100, { message: 'Chức vụ tối đa 100 ký tự.' })
  chucVu?: string;

  @IsOptional()
  @IsString({ message: 'Số điện thoại phải là chuỗi ký tự.' })
  @Matches(/^(0|\+84)[0-9\s.-]{8,14}$/, {
    message: 'Số điện thoại Việt Nam không hợp lệ.',
  })
  @MaxLength(20, { message: 'Số điện thoại tối đa 20 ký tự.' })
  soDienThoai?: string;
}
