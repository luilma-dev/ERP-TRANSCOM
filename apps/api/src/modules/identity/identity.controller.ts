import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { checkOrigin, cookieName, loginName, parse } from './identity-security';

const credentials = z
  .object({
    login: loginName,
    password: z.string().min(1).max(128),
    rememberMe: z.boolean().optional(),
  })
  .strict();

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
});

@Controller('identity')
export class IdentityController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  async login(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: unknown,
  ) {
    checkOrigin(req);
    const { login, password, rememberMe } = parse(credentials, body);
    const { token, seconds, phase, persistent } = await this.auth.login(
      login,
      password,
      rememberMe ?? false,
    );
    res.cookie(cookieName(), token, {
      ...cookieOptions(),
      ...(persistent ? { maxAge: seconds * 1000 } : {}),
    });
    return { phase };
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkOrigin(req);
    await this.auth.logout(req);
    res.clearCookie(cookieName(), cookieOptions());
    return { success: true };
  }

  @Get('me')
  me(@Req() req: Request) {
    return this.auth.authorize(req);
  }
}
