import {
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class UpdateRecruiterDto {
  // Thông tin cá nhân HR (Bảng TaiKhoan)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  userName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  // Thông tin công ty (Bảng CongTy)
  @IsOptional()
  @IsString()
  @MaxLength(150)
  companyName?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @ValidateIf((_o, v) => v !== undefined && v !== null && v !== '')
  @IsString()
  @MaxLength(100)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Website không đúng định dạng HTTP/HTTPS' },
  )
  website?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ValidateIf((_o, v) => v !== undefined && v !== null && v !== '')
  @IsString()
  @MaxLength(255)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Logo URL phải bắt đầu bằng http:// hoặc https://' },
  )
  logoUrl?: string;
}
