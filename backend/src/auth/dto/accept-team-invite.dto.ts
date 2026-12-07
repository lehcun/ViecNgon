import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class AcceptTeamInviteDto {
  @IsNotEmpty({ message: 'Mã lời mời không hợp lệ.' })
  @IsString({ message: 'Mã lời mời phải là chuỗi ký tự.' })
  @MaxLength(200)
  token: string;

  @IsNotEmpty({ message: 'Vui lòng nhập họ và tên.' })
  @IsString({ message: 'Họ và tên phải là chuỗi ký tự.' })
  @MaxLength(100, { message: 'Họ và tên tối đa 100 ký tự.' })
  fullName: string;

  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu.' })
  @IsString({ message: 'Mật khẩu phải là chuỗi ký tự.' })
  @MinLength(8, { message: 'Mật khẩu phải có ít nhất 8 ký tự.' })
  @MaxLength(50, { message: 'Mật khẩu không được vượt quá 50 ký tự.' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]+$/,
    {
      message:
        'Mật khẩu phải chứa ít nhất 1 chữ hoa, 1 chữ thường, 1 số và 1 ký tự đặc biệt (@$!%*?&#).',
    },
  )
  password: string;

  @IsOptional()
  @IsString({ message: 'Số điện thoại phải là chuỗi ký tự.' })
  @Matches(/^(0|\+84)[0-9\s.-]{8,14}$/, {
    message: 'Số điện thoại Việt Nam không hợp lệ.',
  })
  @MaxLength(20, { message: 'Số điện thoại tối đa 20 ký tự.' })
  phone?: string;

  @IsOptional()
  @IsString({ message: 'Chức vụ phải là chuỗi ký tự.' })
  @MaxLength(100, { message: 'Chức vụ tối đa 100 ký tự.' })
  title?: string;
}
