import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { TranslatedColumn } from 'src/common/decorators';
import { TimestampEntity } from 'src/common/entities';
import { TranslatedText, TranslatedTextPatch } from 'src/common/types';
import { MediaAssetEntity } from 'src/core/media/entities';

@Entity('example_content')
export class ExampleContentEntity extends TimestampEntity {
  @TranslatedColumn()
  title: TranslatedText;

  @TranslatedColumn({ nullable: true })
  description: TranslatedTextPatch | null;

  @OneToOne(() => MediaAssetEntity, { nullable: true, eager: true })
  @JoinColumn({ name: 'image_id' })
  image: MediaAssetEntity | null;

  @Column({ type: 'int', default: 0 })
  position: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
