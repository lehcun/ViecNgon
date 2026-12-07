import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class ResubmitKybDto {
  @IsNotEmpty({ message: 'Vui lòng nhập Mã số thuế doanh nghiệp.' })
  @IsString({ message: 'Mã số thuế phải là chuỗi ký tự.' })
  @Matches(/^[0-9]{10}(-[0-9]{3})?$/, {
    message:
      'Mã số thuế không hợp lệ (10 chữ số hoặc 13 chữ số dạng 0123456789-001).',
  })
  @MaxLength(20, { message: 'Mã số thuế tối đa 20 ký tự.' })
  taxCode: string;

  @IsNotEmpty({ message: 'Vui lòng tải lên Giấy phép kinh doanh (GPKD).' })
  @IsString({ message: 'Đường dẫn Giấy phép kinh doanh phải là chuỗi ký tự.' })
  @Matches(/^https?:\/\/\S+$/i, {
    message: 'Đường dẫn Giấy phép kinh doanh không hợp lệ.',
  })
  @MaxLength(255, {
    message: 'Đường dẫn Giấy phép kinh doanh tối đa 255 ký tự.',
  })
  businessLicenseUrl: string;
}
