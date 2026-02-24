import { Injectable } from '@nestjs/common';

@Injectable()
export class QyyAppService {
  getHello(): string {
    return 'Hello World!';
  }
}
