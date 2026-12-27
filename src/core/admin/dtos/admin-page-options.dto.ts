import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PageOptionsDto } from 'src/common/dtos';
import { SortOrder } from 'src/common/enums';
import { BlankToUndefined } from 'src/common/transformers';

export class AdminPageOptionsDto extends PageOptionsDto {
  @IsEnum(SortOrder)
  @IsOptional()
  readonly order?: SortOrder = SortOrder.DESC;

  @BlankToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  readonly search?: string;
}
