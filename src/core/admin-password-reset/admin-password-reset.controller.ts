import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { LoginThrottle, Public, RequestLanguage } from 'src/common/decorators';
import { SupportedLanguage } from 'src/localization/supported-language.enum';
import { AdminPasswordResetService } from './admin-password-reset.service';
import {
  CheckResetTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dtos';

@ApiTags('admin-password-reset')
@Controller('admin')
export class AdminPasswordResetController {
  constructor(
    private readonly adminPasswordResetService: AdminPasswordResetService,
  ) {}

  @Public()
  @LoginThrottle()
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  requestReset(
    @Body() dto: ForgotPasswordDto,
    @RequestLanguage() language: SupportedLanguage,
  ): void {
    void this.adminPasswordResetService.requestReset(dto.email, language);
  }

  @Public()
  @LoginThrottle()
  @Get('reset-password/check')
  checkToken(@Query() dto: CheckResetTokenDto): Promise<void> {
    return this.adminPasswordResetService.checkToken(dto.token);
  }

  @Public()
  @LoginThrottle()
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    return this.adminPasswordResetService.resetPassword(
      dto.token,
      dto.password,
    );
  }
}
