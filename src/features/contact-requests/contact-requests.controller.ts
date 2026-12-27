import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, SubmissionThrottle } from 'src/common/decorators';
import { PageDto, SubmissionPageOptionsDto } from 'src/common/dtos';
import { AdminJwtAuthGuard, RolesGuard } from 'src/core/admin-auth/guards';
import { ContactRequestsService } from './contact-requests.service';
import { CreateContactRequestDto } from './dtos';
import { ContactRequestEntity } from './entities';

@ApiTags('contact-requests')
@Controller('contact-requests')
export class ContactRequestsController {
  constructor(
    private readonly contactRequestsService: ContactRequestsService,
  ) {}

  @Public()
  @SubmissionThrottle()
  @Post()
  submit(@Body() dto: CreateContactRequestDto): Promise<void> {
    return this.contactRequestsService.submit(dto);
  }

  @Public()
  @ApiBearerAuth()
  @UseGuards(AdminJwtAuthGuard, RolesGuard)
  @Get()
  findAll(
    @Query() options: SubmissionPageOptionsDto,
  ): Promise<PageDto<ContactRequestEntity>> {
    return this.contactRequestsService.findAll(options);
  }

  @Public()
  @ApiBearerAuth()
  @UseGuards(AdminJwtAuthGuard, RolesGuard)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.contactRequestsService.remove(id);
  }
}
