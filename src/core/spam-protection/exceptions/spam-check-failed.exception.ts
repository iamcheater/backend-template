import { HttpStatus } from '@nestjs/common';
import { BaseException } from 'src/common/exceptions';

export class SpamCheckFailedException extends BaseException {
  constructor() {
    super('SPAM_CHECK_FAILED', HttpStatus.BAD_REQUEST);
  }
}
