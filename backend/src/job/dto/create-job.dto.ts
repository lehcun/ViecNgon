import {
  IsString,
  IsOptional,
  IsNumber,
  IsDateString,
  IsArray,
  MaxLength,
} from 'class-validator';

export class CreateJobDto {
  @IsString()
  @MaxLength(150)
  tenCongViec: string;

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

  @IsString()
  @MaxLength(50)
  loaiHinh: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  hinhThucLamViec?: string;

  @IsOptional()
  @IsDateString()
  ngayDang?: string;

  @IsOptional()
  @IsDateString()
  ngayHetHan?: string;

  @IsString()
  @MaxLength(30)
  trangThai: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  maTaiKhoan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  maChiNhanh?: string | null;

  @IsArray()
  @IsString({ each: true }) // Kiểm tra đảm bảo mỗi phần tử trong mảng đều là chuỗi (string)
  kyNangs: string[];
}
