import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class PurchasePackageDto {
  @IsString({ message: 'Mã gói dịch vụ phải là chuỗi ký tự.' })
  @IsNotEmpty({ message: 'Vui lòng chọn gói dịch vụ.' })
  @MaxLength(50, { message: 'Mã gói dịch vụ tối đa 50 ký tự.' })
  maGoi: string;
}
