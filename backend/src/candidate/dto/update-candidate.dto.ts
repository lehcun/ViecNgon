import {
  IsString,
  IsOptional,
  IsNumber,
  IsDateString,
  IsIn,
  IsUrl,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class UpdateCandidateDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  userName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  gender?: string;

  @IsOptional()
  @IsNumber()
  yearsOfExperience?: number;

  @ValidateIf((_o, v) => v !== undefined && v !== null && v !== '')
  @IsString()
  @MaxLength(255)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Đường dẫn URL phải bắt đầu bằng http:// hoặc https://' },
  )
  avatarUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  profession?: string;

  @ValidateIf((_o, v) => v !== undefined && v !== null && v !== '')
  @IsString()
  @MaxLength(255)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Đường dẫn URL phải bắt đầu bằng http:// hoặc https://' },
  )
  cvUrl?: string;

  @ValidateIf((_o, v) => v !== undefined && v !== null && v !== '')
  @IsString()
  @MaxLength(255)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Đường dẫn URL phải bắt đầu bằng http:// hoặc https://' },
  )
  personalLink?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @IsOptional()
  @IsString()
  aboutMe?: string;

  @IsOptional()
  @IsIn(['ONLINE', 'PDF'])
  defaultCvType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  defaultCvFileId?: string;

  @IsOptional()
  @IsIn(['ON', 'OFF'])
  trangThaiPortfolio?: 'ON' | 'OFF';
}
