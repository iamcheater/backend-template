import { HttpStatus } from '@nestjs/common';
import { BaseException } from 'src/common/exceptions';

export class ContactRequestNotFoundException extends BaseException {
  constructor() {
    super('CONTACT_REQUEST_NOT_FOUND', HttpStatus.NOT_FOUND);
  }
}
