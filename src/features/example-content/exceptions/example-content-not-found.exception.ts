import { HttpStatus } from '@nestjs/common';
import { BaseException } from 'src/common/exceptions';

export class ExampleContentNotFoundException extends BaseException {
  constructor() {
    super('EXAMPLE_CONTENT_NOT_FOUND', HttpStatus.NOT_FOUND);
  }
}
