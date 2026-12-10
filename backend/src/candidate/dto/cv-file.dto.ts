import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateCvFileDto {
  @IsNotEmpty({ message: 'Tên file không được để trống' })
  @IsString()
  @MaxLength(255)
  fileName: string;

  @IsNotEmpty({ message: 'URL file không được để trống' })
  @IsString()
  @MaxLength(255)
  @IsUrl(
    { protocols: ['https'], require_protocol: true },
    { message: 'URL file CV không hợp lệ.' },
  )
  @Matches(/^https:\/\/res\.cloudinary\.com\//i, {
    message: 'URL file CV phải thuộc hệ thống Cloudinary.',
  })
  fileUrl: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
