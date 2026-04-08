import { Injectable } from '@nestjs/common';
import { SmartSenseService } from './smartsense/smartsense.service';

@Injectable()
export class AppService {
  constructor(private readonly smartSenseService: SmartSenseService) {}

  getApiOverview() {
    return this.smartSenseService.getApiOverview();
  }
}
