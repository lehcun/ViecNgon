import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class UpdateSpotlightBannerDto {
  @ValidateIf((_o, v) => v !== undefined && v !== null && v !== '')
  @IsString()
  @MaxLength(255)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    {
      message:
        'Đường dẫn ảnh bìa Banner phải bắt đầu bằng http:// hoặc https://',
    },
  )
  bannerCoverUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  bannerCity?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bannerTagline?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  bannerBadgeText?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5, {
    message: 'Chỉ được chọn tối đa 5 việc làm nổi bật trên Banner',
  })
  @IsString({ each: true })
  selectedJobIds?: string[];
}
