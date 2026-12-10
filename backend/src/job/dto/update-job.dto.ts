import {
  IsString,
  IsOptional,
  IsNumber,
  IsDateString,
  IsArray,
  MaxLength,
} from 'class-validator';

export class UpdateJobDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  tenCongViec?: string;

  @IsOptional()
  @IsString()
  moTa?: string;

  @IsOptional()
  @IsString()
  yeuCauCongViec?: string;

  @IsOptional()
  @IsString()
  phucLoi?: string;

  @IsOptional()
  @IsNumber()
  mucLuongToiThieu?: number;

  @IsOptional()
  @IsNumber()
  mucLuongToiDa?: number;

  @IsOptional()
  @IsNumber()
  yeuCauKinhNghiem?: number;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  capBac?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  thanhPho?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  loaiHinh?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  hinhThucLamViec?: string;

  @IsOptional()
  @IsDateString()
  ngayHetHan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  maChiNhanh?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  kyNangs?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(30)
  trangThai?: string;
}

