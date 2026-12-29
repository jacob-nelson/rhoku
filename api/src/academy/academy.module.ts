import { Module } from '@nestjs/common';

import { AcademyDeskService } from './academy-desk.service.js';
import { AcademyController } from './academy.controller.js';
import { AcademyService } from './academy.service.js';

@Module({
  controllers: [AcademyController],
  providers: [AcademyService, AcademyDeskService],
})
export class AcademyModule {}
