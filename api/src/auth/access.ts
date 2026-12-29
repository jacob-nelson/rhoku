import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { AccessLevel, AuthUser } from './auth-user.js';

export const ACCESS_KEY = 'rhoku:access';
export const PLATFORM_KEY = 'rhoku:platform';

export const RequireAccess = (module: string, level: AccessLevel) =>
  SetMetadata(ACCESS_KEY, { module, level });

export const PlatformOnly = () => SetMetadata(PLATFORM_KEY, true);

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ user?: AuthUser | null; method: string }>();
    const user = request.user;
    const platformOnly = this.reflector.getAllAndOverride<boolean>(PLATFORM_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const access = this.reflector.getAllAndOverride<{ module: string; level: AccessLevel }>(ACCESS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!platformOnly && !access) return true;
    if (!user) throw new UnauthorizedException();

    if (platformOnly) {
      if (user.kind !== 'platform') throw new ForbiddenException('Platform access required');
      return true;
    }

    if (!access) return true;
    if (user.kind === 'platform') throw new ForbiddenException('Academy access required');
    if (!user.tenantId) throw new ForbiddenException('Academy access required');

    const granted = user.permissions[access.module] ?? 'none';
    if (rank(granted) < rank(access.level)) {
      throw new ForbiddenException('You do not have access to this module');
    }

    const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    if (mutating && (user.subscriptionStatus === 'suspended' || user.subscriptionStatus === 'cancelled')) {
      throw new ForbiddenException('This academy subscription cannot change records');
    }
    return true;
  }
}

function rank(level: AccessLevel) {
  return level === 'write' ? 2 : level === 'read' ? 1 : 0;
}
