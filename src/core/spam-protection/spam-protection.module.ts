import { Module } from '@nestjs/common';
import { SpamProtectionService } from './spam-protection.service';

@Module({
  providers: [SpamProtectionService],
  exports: [SpamProtectionService],
})
export class SpamProtectionModule {}
