import { Inject, Injectable, Logger } from '@nestjs/common';
import { EMAIL_PROVIDER } from './constants';
import { EmailMessage, EmailProvider } from './interfaces';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @Inject(EMAIL_PROVIDER)
    private readonly provider: EmailProvider,
  ) {}

  async send(message: EmailMessage): Promise<void> {
    try {
      await this.provider.send(message);
    } catch (error) {
      this.logger.error(
        'Sending an email failed',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
