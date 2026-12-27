import { Column, Entity } from 'typeorm';
import { TimestampEntity } from 'src/common/entities';
import { SubmissionLanguage } from 'src/common/enums';

@Entity('contact_requests')
export class ContactRequestEntity extends TimestampEntity {
  @Column()
  name: string;

  @Column()
  phone: string;

  @Column({ type: 'varchar', nullable: true })
  email: string | null;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'enum', enum: SubmissionLanguage })
  language: SubmissionLanguage;

  @Column({ name: 'source_page' })
  sourcePage: string;

  @Column({ name: 'page_url', type: 'varchar', nullable: true })
  pageUrl: string | null;
}
