import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { TrimTranslatedText } from 'src/common/transformers';
import { TranslatedTextPatch } from 'src/common/types';
import { IsTranslatedText } from 'src/common/validators';

export class UpdateExampleContentDto {
  @ValidateIf((_dto, value) => value !== undefined)
  @TrimTranslatedText()
  @IsTranslatedText({ partial: true, maxLength: 200 })
  title?: TranslatedTextPatch;

  @IsOptional()
  @TrimTranslatedText()
  @IsTranslatedText({
    partial: true,
    allowClearingDefault: true,
    maxLength: 5000,
  })
  description?: TranslatedTextPatch | null;

  @IsOptional()
  @IsString()
  imageKey?: string | null;

  @ValidateIf((_dto, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(100000)
  position?: number;

  @ValidateIf((_dto, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
