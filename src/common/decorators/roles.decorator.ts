// src/modules/auth/decorators/roles.decorator.ts
import { SetMetadata } from '@nestjs/common';

// Key to store roles metadata
export const ROLES_KEY = 'roles';

/**
 * Roles decorator
 * Usage:
 *  @Roles('admin', 'customer')
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
