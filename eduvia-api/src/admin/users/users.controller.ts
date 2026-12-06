import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../../auth/auth.guard.js';
import { Req } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard.js';
import { AdminGuard } from '../verification/admin.guard.js';
import { UsersService } from './users.service.js';
import type { ListUsersQuery } from './dto/index.js';
import type { UpdateUserStatusRequest } from './dto/index.js';

@Controller('admin/users')
@UseGuards(AuthGuard, AdminGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async listUsers(@Query() query: ListUsersQuery) {
    return this.usersService.listUsers(query);
  }

  @Patch(':userId')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async updateUserStatus(
    @Param('userId') userId: string,
    @Body() body: UpdateUserStatusRequest,
    @Req() req: AuthenticatedRequest,
  ) {
    const { isActive } = body;

    if (isActive === undefined || isActive === null) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'isActive wajib diisi',
      });
    }

    const actorId = req.user?.userId;
    if (!actorId) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'userId tidak tersedia',
      });
    }

    return this.usersService.updateUserStatus(userId, isActive, actorId);
  }
}
