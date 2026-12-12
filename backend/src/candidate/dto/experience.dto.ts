import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateExperienceDto {
  @IsNotEmpty({ message: 'Tên công ty không được để trống' })
  @IsString()
  @MaxLength(150)
  companyName: string;

  @IsNotEmpty({ message: 'Vị trí công việc không được để trống' })
  @IsString()
  @MaxLength(100)
  position: string;

  @IsNotEmpty({ message: 'Ngày bắt đầu không được để trống' })
  @IsDateString(
    {},
    { message: 'Ngày bắt đầu phải là định dạng ngày hợp lệ (YYYY-MM-DD)' },
  )
  startDate: string;

  @IsOptional()
  @IsDateString(
    {},
    { message: 'Ngày kết thúc phải là định dạng ngày hợp lệ (YYYY-MM-DD)' },
  )
  endDate?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateExperienceDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  companyName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  position?: string;

  @IsOptional()
  @IsDateString(
    {},
    { message: 'Ngày bắt đầu phải là định dạng ngày hợp lệ (YYYY-MM-DD)' },
  )
  startDate?: string;

  @IsOptional()
  @IsDateString(
    {},
    { message: 'Ngày kết thúc phải là định dạng ngày hợp lệ (YYYY-MM-DD)' },
  )
  endDate?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
