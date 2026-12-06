import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class CandidateSkillInputDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên kỹ năng không được để trống' })
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  level?: string;
}

export class ReplaceCandidateSkillsDto {
  @IsArray()
  @ArrayMaxSize(30, { message: 'Tối đa 30 kỹ năng trên hồ sơ' })
  @ValidateNested({ each: true })
  @Type(() => CandidateSkillInputDto)
  skills: CandidateSkillInputDto[];
}

export class CreateLanguageDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên ngoại ngữ không được để trống' })
  @MaxLength(50)
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Trình độ ngoại ngữ không được để trống' })
  @MaxLength(50)
  proficiency: string;
}

export class UpdateLanguageDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Tên ngoại ngữ không được để trống' })
  @MaxLength(50)
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Trình độ ngoại ngữ không được để trống' })
  @MaxLength(50)
  proficiency?: string;
}
