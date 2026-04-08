import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SmartSenseService } from './smartsense/smartsense.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService, SmartSenseService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return SmartSense API metadata', () => {
      expect(appController.getApiOverview()).toMatchObject({
        name: 'SmartSense API',
      });
    });
  });
});
