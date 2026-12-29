import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { AccessGuard } from './access.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RedisSessionStore } from './redis-session.store.js';
import { SessionAuth } from './session-auth.provider.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [AuthController],
  providers: [
    UsersService,
    AuthService,
    RedisSessionStore,
    SessionAuth,
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
  exports: [UsersService, AuthService],
})
export class AuthModule {}
