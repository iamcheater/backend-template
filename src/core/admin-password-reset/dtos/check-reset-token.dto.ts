import { IsNotEmpty, IsString } from 'class-validator';

export class CheckResetTokenDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}
