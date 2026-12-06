import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
  HttpCode,
  BadRequestException,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";
import { AuthGuard } from "./auth.guard.js";
import type { LoginRequest } from "./dto/login-request.dto.js";
import type { RefreshTokenRequest } from "./dto/refresh-token-request.dto.js";
import type { TokenPairResponse } from "./dto/token-pair-response.dto.js";
import type { CurrentUserResponse } from "./dto/current-user-response.dto.js";
import { AuthError } from "./auth.exception.js";

// ttl dalam milidetik (lihat @nestjs/throttler).
const RATE_LIMIT = { limit: 3, ttl: 60_000 };
const ME_RATE_LIMIT = { limit: 60, ttl: 60_000 };

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  @Throttle({ default: { limit: RATE_LIMIT.limit, ttl: RATE_LIMIT.ttl } })
  async login(@Body() body: LoginRequest) {
    const { email, password } = body;

    if (!email || !password) {
      throw new BadRequestException({
        statusCode: 400,
        code: "BAD_REQUEST",
        message: "email dan password wajib diisi",
      });
    }

    try {
      return await this.authService.login(email, password);
    } catch (error: unknown) {
      if (error instanceof AuthError) {
        throw error;
      }
      throw new BadRequestException({
        statusCode: 400,
        code: "BAD_REQUEST",
        message: error instanceof Error ? error.message : "Terjadi kesalahan saat masuk",
      });
    }
  }

  @Post("refresh")
  @Throttle({ default: { limit: RATE_LIMIT.limit, ttl: RATE_LIMIT.ttl } })
  async refresh(@Body() body: RefreshTokenRequest): Promise<TokenPairResponse> {
    const { refreshToken } = body;

    if (!refreshToken) {
      throw new BadRequestException({
        statusCode: 400,
        code: "BAD_REQUEST",
        message: "refreshToken wajib diisi",
      });
    }

    try {
      return await this.authService.refresh(refreshToken);
    } catch (error: unknown) {
      if (error instanceof AuthError) {
        throw error;
      }
      throw new BadRequestException({
        statusCode: 400,
        code: "BAD_REQUEST",
        message: error instanceof Error ? error.message : "Terjadi kesalahan saat memperbarui token",
      });
    }
  }

  @Post("logout")
  @HttpCode(204)
  @Throttle({ default: { limit: RATE_LIMIT.limit, ttl: RATE_LIMIT.ttl } })
  async logout(@Body() body: RefreshTokenRequest): Promise<void> {
    const { refreshToken } = body;

    if (!refreshToken) {
      throw new BadRequestException({
        statusCode: 400,
        code: "BAD_REQUEST",
        message: "refreshToken wajib diisi",
      });
    }

    await this.authService.logout(refreshToken);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: ME_RATE_LIMIT.limit, ttl: ME_RATE_LIMIT.ttl } })
  async me(@Req() req: AuthenticatedRequest): Promise<CurrentUserResponse> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestException({
        statusCode: 400,
        code: "BAD_REQUEST",
        message: "userId tidak tersedia",
      });
    }

    return await this.authService.me(userId);
  }
}
