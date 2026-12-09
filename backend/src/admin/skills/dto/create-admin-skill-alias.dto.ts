import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateAdminSkillAliasDto {
  @IsString({ message: 'Tên từ đồng nghĩa (Alias) phải là chuỗi hợp lệ.' })
  @MinLength(1, { message: 'Vui lòng nhập tên từ đồng nghĩa.' })
  @MaxLength(100, { message: 'Tên từ đồng nghĩa tối đa 100 ký tự.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : ''))
  tenAlias: string;
}
