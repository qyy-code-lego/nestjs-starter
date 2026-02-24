import { Controller, Get } from '@nestjs/common';
import { QyyAppService } from './qyy-app.service';

@Controller()
export class QyyAppController {
  constructor(private readonly qyyAppService: QyyAppService) {}

  @Get()
  getHello(): string {
    return this.qyyAppService.getHello();
  }
}
