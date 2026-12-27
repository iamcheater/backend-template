import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SpamCheckFailedException } from './exceptions';

export const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 5000;

@Injectable()
export class SpamProtectionService {
  private readonly logger = new Logger(SpamProtectionService.name);
  private readonly secretKey?: string;

  constructor(configService: ConfigService) {
    this.secretKey = configService.get<string>('spamProtection.secretKey');
  }

  async verify(token?: string): Promise<void> {
    if (!this.secretKey) {
      this.logger.warn(
        'Spam protection is not configured (TURNSTILE_SECRET_KEY); accepting the submission unchecked',
      );
      return;
    }

    if (!token || !(await this.isHuman(this.secretKey, token))) {
      throw new SpamCheckFailedException();
    }
  }

  private async isHuman(secret: string, token: string): Promise<boolean> {
    try {
      const response = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, response: token }),
        signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
      });
      const result = (await response.json()) as { success?: boolean };

      return result.success === true;
    } catch (error) {
      this.logger.error(
        'Checking a submission with Turnstile failed',
        error instanceof Error ? error.stack : String(error),
      );
      return false;
    }
  }
}
