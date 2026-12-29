import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';

import { PlatformOnly } from '../auth/access.js';
import type { AuthUser } from '../auth/auth-user.js';
import {
  planWriteSchema,
  tenantCreateSchema,
  tenantUpdateSchema,
  type PlanWriteDto,
  type TenantCreateDto,
  type TenantUpdateDto,
} from './platform.schemas.js';
import { PlatformService } from './platform.service.js';

@Controller('platform')
export class PlatformController {
  constructor(private readonly platform: PlatformService) {}

  @PlatformOnly()
  @Get('workspace')
  workspace() {
    return this.platform.catalog();
  }

  @PlatformOnly()
  @Get('plans')
  listPlans() {
    return this.platform.listPlans();
  }

  @PlatformOnly()
  @Post('plans')
  createPlan(@CurrentUser() user: AuthUser, @Body({ schema: planWriteSchema }) body: PlanWriteDto) {
    return this.platform.createPlan(user, body);
  }

  @PlatformOnly()
  @Patch('plans/:id')
  updatePlan(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: planWriteSchema.partial() }) body: Partial<PlanWriteDto>,
  ) {
    return this.platform.updatePlan(user, id, body);
  }

  @PlatformOnly()
  @Get('tenants')
  listTenants() {
    return this.platform.listTenants();
  }

  @PlatformOnly()
  @Post('tenants')
  createTenant(@CurrentUser() user: AuthUser, @Body({ schema: tenantCreateSchema }) body: TenantCreateDto) {
    return this.platform.createTenant(user, body);
  }

  @PlatformOnly()
  @Patch('tenants/:id')
  updateTenant(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: tenantUpdateSchema }) body: TenantUpdateDto,
  ) {
    return this.platform.updateTenant(user, id, body);
  }

  @PlatformOnly()
  @Get('audit')
  listAudit() {
    return this.platform.listAudit();
  }

  @PlatformOnly()
  @Post('tenants/:id/support')
  startSupport(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.platform.startSupport(user, id);
  }

  @Post('support/end')
  endSupport(@CurrentUser() user: AuthUser) {
    return this.platform.endSupport(user);
  }
}
