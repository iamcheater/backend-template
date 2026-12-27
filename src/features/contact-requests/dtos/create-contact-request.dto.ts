import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PublicSubmissionDto } from 'src/common/dtos';
import { BlankToUndefined, Trim } from 'src/common/transformers';
import { IsValidPhone } from 'src/common/validators';

export class CreateContactRequestDto extends PublicSubmissionDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Trim()
  @IsValidPhone()
  phone: string;

  @BlankToUndefined()
  @IsOptional()
  @IsEmail()
  email?: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  spamToken?: string;
}
