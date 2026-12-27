import { IsNotEmpty, IsString } from 'class-validator';
import { IsStrongPassword } from 'src/common/validators';

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsStrongPassword()
  password: string;
}
