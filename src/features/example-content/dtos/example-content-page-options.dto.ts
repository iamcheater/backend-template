import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PageOptionsDto } from 'src/common/dtos';
import { BlankToUndefined } from 'src/common/transformers';

export class ExampleContentPageOptionsDto extends PageOptionsDto {
  @BlankToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  readonly search?: string;
}
