import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AdminService } from 'src/core/admin/admin.service';
import { AdminEntity } from 'src/core/admin/entities';
import { AdminNotFoundException } from 'src/core/admin/exceptions';
import { EmailService, escapeHtml } from 'src/core/email';
import { LocalizationService } from 'src/localization/localization.service';
import { SupportedLanguage } from 'src/localization/supported-language.enum';
import { InvalidResetTokenException } from './exceptions';

export const RESET_TOKEN_LIFETIME_MINUTES = 30;
export const RESET_PASSWORD_PATH = '/reset-password';
const RESET_TOKEN_TYPE = 'admin-password-reset';

interface ResetTokenPayload {
  sub: number;
  type: string;
}

@Injectable()
export class AdminPasswordResetService {
  private readonly logger = new Logger(AdminPasswordResetService.name);

  constructor(
    private readonly adminService: AdminService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
    private readonly localizationService: LocalizationService,
    private readonly configService: ConfigService,
  ) {}

  async requestReset(
    email: string,
    language: SupportedLanguage,
  ): Promise<void> {
    try {
      const admin = await this.adminService.findByEmailWithPassword(email);

      if (!admin) {
        return;
      }

      await this.sendResetEmail(admin, language);
    } catch (error) {
      this.logger.error(
        'Requesting a password reset failed',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async checkToken(token: string): Promise<void> {
    await this.adminOf(token);
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const admin = await this.adminOf(token);

    await this.adminService.resetPassword(admin.id, password);
  }

  private async sendResetEmail(
    admin: AdminEntity,
    language: SupportedLanguage,
  ): Promise<void> {
    const dashboardUrl = this.configService
      .get<string>('app.adminDashboardUrl')
      ?.replace(/\/+$/, '');

    if (!dashboardUrl) {
      this.logger.warn(
        'ADMIN_DASHBOARD_URL is not set; skipping password reset email',
      );
      return;
    }

    const link = `${dashboardUrl}${RESET_PASSWORD_PATH}?token=${this.signToken(admin)}`;
    const translate = (key: string) =>
      this.localizationService.translate(`email.${key}`, language, {
        minutes: RESET_TOKEN_LIFETIME_MINUTES,
      });
    const intro = translate('PASSWORD_RESET_INTRO');
    const action = translate('PASSWORD_RESET_ACTION');
    const note = translate('PASSWORD_RESET_NOTE');

    await this.emailService.send({
      to: admin.email,
      subject: translate('PASSWORD_RESET_SUBJECT'),
      text: [intro, link, note].join('\n\n'),
      html: [
        `<p>${escapeHtml(intro)}</p>`,
        `<p><a href="${escapeHtml(link)}">${escapeHtml(action)}</a></p>`,
        `<p>${escapeHtml(note)}</p>`,
      ].join(''),
    });
  }

  private signToken(admin: AdminEntity): string {
    const payload: ResetTokenPayload = {
      sub: admin.id,
      type: RESET_TOKEN_TYPE,
    };

    return this.jwtService.sign(payload, {
      secret: this.secretFor(admin),
      expiresIn: `${RESET_TOKEN_LIFETIME_MINUTES}m`,
    });
  }

  private async adminOf(token: string): Promise<AdminEntity> {
    const unverified = this.jwtService.decode<ResetTokenPayload | null>(token);

    if (
      unverified?.type !== RESET_TOKEN_TYPE ||
      !Number.isInteger(unverified.sub)
    ) {
      throw new InvalidResetTokenException();
    }

    const admin = await this.findAdmin(unverified.sub);

    try {
      this.jwtService.verify(token, { secret: this.secretFor(admin) });
    } catch {
      throw new InvalidResetTokenException();
    }

    return admin;
  }

  private async findAdmin(id: number): Promise<AdminEntity> {
    try {
      return await this.adminService.findByIdWithPassword(id);
    } catch (error) {
      if (error instanceof AdminNotFoundException) {
        throw new InvalidResetTokenException();
      }

      throw error;
    }
  }

  private secretFor(admin: AdminEntity): string {
    const jwtSecret = this.configService.getOrThrow<string>(
      'adminAuth.jwtSecret',
    );

    return `${jwtSecret}.${admin.password}`;
  }
}
