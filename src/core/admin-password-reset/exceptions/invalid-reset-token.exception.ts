import { HttpStatus } from '@nestjs/common';
import { BaseException } from 'src/common/exceptions';

export class InvalidResetTokenException extends BaseException {
  constructor() {
    super('INVALID_RESET_TOKEN', HttpStatus.BAD_REQUEST);
  }
}
