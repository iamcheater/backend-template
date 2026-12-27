import { EmailMessage } from './email-message.interface';

export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}
