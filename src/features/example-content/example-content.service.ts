import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { runOnTransactionCommit, Transactional } from 'typeorm-transactional';
import { PageDto, PageMetaDto } from 'src/common/dtos';
import { ContentChangedEvent, EventName } from 'src/common/events';
import { TranslatedText, TranslatedTextPatch } from 'src/common/types';
import { escapeLikePattern } from 'src/common/utils';
import { MediaAssetEntity } from 'src/core/media/entities';
import { UploadPurpose } from 'src/core/media/enums';
import { MediaService } from 'src/core/media/media.service';
import { SupportedLanguage } from 'src/localization/supported-language.enum';
import {
  localize,
  mergeTranslatedText,
} from 'src/localization/translated-text.util';
import { EXAMPLE_CONTENT_TAG } from './constants';
import {
  CreateExampleContentDto,
  ExampleContentPageOptionsDto,
  ExampleContentResponseDto,
  PublicExampleContentDto,
  UpdateExampleContentDto,
} from './dtos';
import { ExampleContentEntity } from './entities';
import { ExampleContentNotFoundException } from './exceptions';

@Injectable()
export class ExampleContentService {
  constructor(
    @InjectRepository(ExampleContentEntity)
    private readonly repository: Repository<ExampleContentEntity>,
    private readonly mediaService: MediaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async findActive(
    language: SupportedLanguage,
  ): Promise<PublicExampleContentDto[]> {
    const items = await this.repository.find({
      where: { isActive: true },
      order: { position: 'ASC', id: 'ASC' },
    });

    return items.map((item) => ({
      id: item.id,
      title: localize(item.title, language) ?? '',
      description: localize(item.description, language),
      imageUrl: this.imageUrlOf(item),
    }));
  }

  async findAll(
    options: ExampleContentPageOptionsDto,
  ): Promise<PageDto<ExampleContentResponseDto>> {
    const query = this.repository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.image', 'image')
      .orderBy('item.position', options.order)
      .addOrderBy('item.id', options.order)
      .skip(options.skip)
      .take(options.take);

    if (options.search) {
      query.andWhere('CAST(item.title AS text) ILIKE :search', {
        search: `%${escapeLikePattern(options.search)}%`,
      });
    }

    const [items, itemCount] = await query.getManyAndCount();

    return new PageDto(
      items.map((item) => this.toResponse(item)),
      new PageMetaDto({ pageOptionsDto: options, itemCount }),
    );
  }

  async findOne(id: number): Promise<ExampleContentResponseDto> {
    return this.toResponse(await this.getEntity(id));
  }

  @Transactional()
  async create(
    dto: CreateExampleContentDto,
  ): Promise<ExampleContentResponseDto> {
    const saved = await this.repository.save(
      this.repository.create({
        title: mergeTranslatedText<TranslatedText>(null, dto.title),
        description: this.mergeDescription(null, dto.description ?? null),
        image: dto.imageKey ? await this.attachImage(dto.imageKey) : null,
        position: dto.position,
        isActive: dto.isActive,
      }),
    );

    this.emitChangedAfterCommit();
    return this.toResponse(saved);
  }

  @Transactional()
  async update(
    id: number,
    dto: UpdateExampleContentDto,
  ): Promise<ExampleContentResponseDto> {
    const item = await this.getEntity(id);
    const previousImage = item.image;

    if (dto.title !== undefined) {
      item.title = mergeTranslatedText(item.title, dto.title);
    }

    if (dto.description !== undefined) {
      item.description = this.mergeDescription(
        item.description,
        dto.description,
      );
    }

    if (dto.imageKey !== undefined && dto.imageKey !== previousImage?.key) {
      item.image = dto.imageKey ? await this.attachImage(dto.imageKey) : null;
    }

    item.position = dto.position ?? item.position;
    item.isActive = dto.isActive ?? item.isActive;

    const saved = await this.repository.save(item);

    if (previousImage && previousImage.id !== saved.image?.id) {
      await this.mediaService.deleteAssets([previousImage]);
    }

    this.emitChangedAfterCommit();
    return this.toResponse(saved);
  }

  @Transactional()
  async remove(id: number): Promise<void> {
    const item = await this.getEntity(id);

    await this.repository.delete(id);

    if (item.image) {
      await this.mediaService.deleteAssets([item.image]);
    }

    this.emitChangedAfterCommit();
  }

  private async getEntity(id: number): Promise<ExampleContentEntity> {
    const item = await this.repository.findOne({ where: { id } });

    if (!item) {
      throw new ExampleContentNotFoundException();
    }

    return item;
  }

  private attachImage(key: string): Promise<MediaAssetEntity> {
    return this.mediaService.attachFromKey(key, UploadPurpose.EXAMPLE_IMAGE);
  }

  private mergeDescription(
    current: TranslatedTextPatch | null,
    patch: TranslatedTextPatch | null,
  ): TranslatedTextPatch | null {
    if (!patch) {
      return null;
    }

    const merged = mergeTranslatedText(current, patch);

    return Object.keys(merged).length > 0 ? merged : null;
  }

  private imageUrlOf(item: ExampleContentEntity): string | null {
    return item.image
      ? this.mediaService.resolveMediaUrls(item.image).url
      : null;
  }

  private toResponse(item: ExampleContentEntity): ExampleContentResponseDto {
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      imageKey: item.image?.key ?? null,
      imageUrl: this.imageUrlOf(item),
      position: item.position,
      isActive: item.isActive,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  private emitChangedAfterCommit(): void {
    runOnTransactionCommit(() => {
      this.eventEmitter.emit(
        EventName.CONTENT_CHANGED,
        new ContentChangedEvent(EXAMPLE_CONTENT_TAG),
      );
    });
  }
}
