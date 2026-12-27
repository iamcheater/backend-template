import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, RequestLanguage } from 'src/common/decorators';
import { PageDto } from 'src/common/dtos';
import { AdminJwtAuthGuard, RolesGuard } from 'src/core/admin-auth/guards';
import { SupportedLanguage } from 'src/localization/supported-language.enum';
import {
  CreateExampleContentDto,
  ExampleContentPageOptionsDto,
  ExampleContentResponseDto,
  PublicExampleContentDto,
  UpdateExampleContentDto,
} from './dtos';
import { ExampleContentService } from './example-content.service';

@ApiTags('example-content')
@Controller('example-content')
export class ExampleContentController {
  constructor(private readonly exampleContentService: ExampleContentService) {}

  @Public()
  @Get('active')
  findActive(
    @RequestLanguage() language: SupportedLanguage,
  ): Promise<PublicExampleContentDto[]> {
    return this.exampleContentService.findActive(language);
  }

  @Public()
  @ApiBearerAuth()
  @UseGuards(AdminJwtAuthGuard, RolesGuard)
  @Get()
  findAll(
    @Query() options: ExampleContentPageOptionsDto,
  ): Promise<PageDto<ExampleContentResponseDto>> {
    return this.exampleContentService.findAll(options);
  }

  @Public()
  @ApiBearerAuth()
  @UseGuards(AdminJwtAuthGuard, RolesGuard)
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ExampleContentResponseDto> {
    return this.exampleContentService.findOne(id);
  }

  @Public()
  @ApiBearerAuth()
  @UseGuards(AdminJwtAuthGuard, RolesGuard)
  @Post()
  create(
    @Body() dto: CreateExampleContentDto,
  ): Promise<ExampleContentResponseDto> {
    return this.exampleContentService.create(dto);
  }

  @Public()
  @ApiBearerAuth()
  @UseGuards(AdminJwtAuthGuard, RolesGuard)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateExampleContentDto,
  ): Promise<ExampleContentResponseDto> {
    return this.exampleContentService.update(id, dto);
  }

  @Public()
  @ApiBearerAuth()
  @UseGuards(AdminJwtAuthGuard, RolesGuard)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.exampleContentService.remove(id);
  }
}
