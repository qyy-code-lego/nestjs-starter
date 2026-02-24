import { Test, TestingModule } from '@nestjs/testing';
import { QyyAppController } from './qyy-app.controller';
import { QyyAppService } from './qyy-app.service';

describe('QyyAppController', () => {
  let qyyAppController: QyyAppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [QyyAppController],
      providers: [QyyAppService],
    }).compile();

    qyyAppController = app.get<QyyAppController>(QyyAppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(qyyAppController.getHello()).toBe('Hello World!');
    });
  });
});
