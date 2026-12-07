import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateDonXinViecDto {
  @IsNotEmpty({ message: 'Mã công việc không được để trống' })
  @IsString()
  maCongViec: string;

  @IsOptional()
  @IsString()
  chiTiet?: string; // Thư ứng tuyển (Cover letter)

  @IsOptional()
  @IsString()
  coverLetter?: string; // Alias cho thư ứng tuyển

  @IsNotEmpty({
    message: 'Vui lòng chọn CV từ Thư viện CV hoặc tải lên CV PDF.',
  })
  @IsString()
  maCvFile: string; // Mã file CV trong Thư viện (PDF tải lên hoặc CV tạo từ mẫu)
}
