import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, Public, SignInService } from '@nestjs/authentication';

import type { AuthUser } from './auth-user.js';
import { platformSignInSchema, tenantSignInSchema, type PlatformSignInDto, type TenantSignInDto } from './auth.schemas.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Post('platform/sign-in')
  @HttpCode(200)
  signInPlatform(@Body({ schema: platformSignInSchema }) body: PlatformSignInDto) {
    return this.auth.signInPlatform(body.email, body.password);
  }

  @Public()
  @Post('tenant/sign-in')
  @HttpCode(200)
  signInTenant(@Body({ schema: tenantSignInSchema }) body: TenantSignInDto) {
    return this.auth.signInTenant(body.email, body.password, body.slug);
  }

  @Public()
  @Post('sign-out')
  @HttpCode(200)
  async signOut() {
    await this.signInService.signOut();
    return { signedOut: true };
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }
}
