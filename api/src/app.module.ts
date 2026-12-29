import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';

import { AcademyModule } from './academy/academy.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { PlatformModule } from './platform/platform.module.js';
import { QueuesModule } from './queues/queues.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthenticationModule.forRoot({
      session: {
        idleTtl: '8h',
        absoluteTtl: '14d',
        trustedOrigins: ['http://localhost:3000', 'http://127.0.0.1:3000'],
      },
    }),
    DatabaseModule,
    AuthModule,
    PlatformModule,
    AcademyModule,
    QueuesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
