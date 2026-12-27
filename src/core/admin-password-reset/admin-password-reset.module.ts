import { Module } from '@nestjs/common';
import { AdminAuthModule } from 'src/core/admin-auth/admin-auth.module';
import { AdminModule } from 'src/core/admin/admin.module';
import { EmailModule } from 'src/core/email';
import { LocalizationModule } from 'src/localization/localization.module';
import { AdminPasswordResetController } from './admin-password-reset.controller';
import { AdminPasswordResetService } from './admin-password-reset.service';

@Module({
  imports: [AdminModule, EmailModule, AdminAuthModule, LocalizationModule],
  controllers: [AdminPasswordResetController],
  providers: [AdminPasswordResetService],
})
export class AdminPasswordResetModule {}
