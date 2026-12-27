import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { TrimTranslatedText } from 'src/common/transformers';
import { TranslatedText, TranslatedTextPatch } from 'src/common/types';
import { IsTranslatedText } from 'src/common/validators';

export class CreateExampleContentDto {
  @TrimTranslatedText()
  @IsTranslatedText({ maxLength: 200 })
  title: TranslatedText;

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

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  position?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
