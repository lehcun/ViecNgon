import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateTeamInviteDto {
  @IsNotEmpty({ message: 'Vui lòng nhập email của nhân sự HR cần mời.' })
  @IsEmail({}, { message: 'Địa chỉ email không hợp lệ.' })
  @MaxLength(100, { message: 'Email tối đa 100 ký tự.' })
  email: string;
}

export class DeactivateTeamMemberDto {
  @IsOptional()
  @IsString({ message: 'Mã nhân sự nhận chuyển giao không hợp lệ.' })
  @MaxLength(50)
  handoverToNtdId?: string;

  @IsOptional()
  @IsString({ message: 'Lý do phải là chuỗi ký tự.' })
  @MaxLength(255)
  reason?: string;
}

export class UpdateTeamMemberRoleDto {
  @IsNotEmpty({ message: 'Vui lòng chọn vai trò mới.' })
  @IsIn(['OWNER', 'RECRUITER'], {
    message: 'Vai trò hợp lệ chỉ gồm OWNER hoặc RECRUITER.',
  })
  vaiTroTrongCongTy: 'OWNER' | 'RECRUITER';
}
