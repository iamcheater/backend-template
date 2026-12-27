import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from 'src/core/notifications';
import { SpamProtectionModule } from 'src/core/spam-protection';
import { ContactRequestsController } from './contact-requests.controller';
import { ContactRequestsService } from './contact-requests.service';
import { ContactRequestEntity } from './entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactRequestEntity]),
    NotificationsModule,
    SpamProtectionModule,
  ],
  controllers: [ContactRequestsController],
  providers: [ContactRequestsService],
})
export class ContactRequestsModule {}
