import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailMessage, EmailProvider } from '../interfaces';

export const RESEND_EMAILS_URL = 'https://api.resend.com/emails';
const RESEND_TIMEOUT_MS = 5000;

@Injectable()
export class ResendProvider implements EmailProvider {
  private readonly logger = new Logger(ResendProvider.name);
  private readonly apiKey?: string;
  private readonly from?: string;

  constructor(configService: ConfigService) {
    this.apiKey = configService.get<string>('email.resendApiKey');
    this.from = configService.get<string>('email.from');
  }

  async send(message: EmailMessage): Promise<void> {
    if (!this.apiKey || !this.from) {
      this.logger.warn(
        'Email is not configured (RESEND_API_KEY/EMAIL_FROM); skipping email',
      );
      return;
    }

    const response = await fetch(RESEND_EMAILS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(
        `Resend answered with status ${response.status}: ${await response.text()}`,
      );
    }
  }
}
