import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateApplicationStatusDto {
  @IsString()
  @IsNotEmpty({ message: 'Trạng thái tuyển dụng không được để trống.' })
  status: string;

  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  emailSubject?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  emailContent?: string;
}
