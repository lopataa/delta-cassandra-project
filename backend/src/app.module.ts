import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SmartSenseController } from './smartsense/smartsense.controller';
import { SmartSenseService } from './smartsense/smartsense.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [AppController, SmartSenseController],
  providers: [AppService, SmartSenseService],
})
export class AppModule {}
