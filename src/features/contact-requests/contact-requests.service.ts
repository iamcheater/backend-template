import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  PageDto,
  PageMetaDto,
  SubmissionPageOptionsDto,
} from 'src/common/dtos';
import { applySubmissionFilters } from 'src/common/utils';
import { NotifierService } from 'src/core/notifications';
import { SpamProtectionService } from 'src/core/spam-protection';
import { CreateContactRequestDto } from './dtos';
import { ContactRequestEntity } from './entities';
import { ContactRequestNotFoundException } from './exceptions';

@Injectable()
export class ContactRequestsService {
  constructor(
    @InjectRepository(ContactRequestEntity)
    private readonly repository: Repository<ContactRequestEntity>,
    private readonly notifierService: NotifierService,
    private readonly spamProtectionService: SpamProtectionService,
  ) {}

  async submit(dto: CreateContactRequestDto): Promise<void> {
    if (dto.website) {
      return;
    }

    await this.spamProtectionService.verify(dto.spamToken);

    const saved = await this.repository.save(
      this.repository.create({
        name: dto.name,
        phone: dto.phone,
        email: dto.email ?? null,
        message: dto.message,
        language: dto.language,
        sourcePage: dto.sourcePage,
        pageUrl: dto.pageUrl ?? null,
      }),
    );

    void this.notifierService.notify({
      title: `New contact request #${saved.id}`,
      fields: [
        { label: 'Name', value: saved.name },
        { label: 'Phone', value: saved.phone },
        ...(saved.email ? [{ label: 'Email', value: saved.email }] : []),
        { label: 'Message', value: saved.message },
      ],
      adminPath: `/contact-requests?search=${encodeURIComponent(`#${saved.id}`)}`,
    });
  }

  async findAll(
    options: SubmissionPageOptionsDto,
  ): Promise<PageDto<ContactRequestEntity>> {
    const query = this.repository
      .createQueryBuilder('request')
      .orderBy('request.createdAt', options.order)
      .addOrderBy('request.id', options.order)
      .skip(options.skip)
      .take(options.take);

    applySubmissionFilters(query, 'request', options, {
      text: ['name', 'email', 'message'],
      phone: 'phone',
    });

    const [requests, itemCount] = await query.getManyAndCount();

    return new PageDto(
      requests,
      new PageMetaDto({ pageOptionsDto: options, itemCount }),
    );
  }

  async remove(id: number): Promise<void> {
    const { affected } = await this.repository.delete(id);

    if (!affected) {
      throw new ContactRequestNotFoundException();
    }
  }
}
