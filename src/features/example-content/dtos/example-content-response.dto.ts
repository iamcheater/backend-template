import { TranslatedText, TranslatedTextPatch } from 'src/common/types';

export class ExampleContentResponseDto {
  id: number;
  title: TranslatedText;
  description: TranslatedTextPatch | null;
  imageKey: string | null;
  imageUrl: string | null;
  position: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
