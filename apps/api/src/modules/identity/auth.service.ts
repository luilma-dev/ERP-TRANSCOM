import {
  ForbiddenException,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify as verifyPassword } from 'argon2';
import { randomBytes } from 'node:crypto';
import type { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import type { Permission } from '../../generated/prisma/enums';
import {
  digest,
  getPermissions,
  lockIdentity,
  readToken,
  userRoles,
} from './identity-security';

const sessionSeconds = 28_800;
const rememberSessionSeconds = 604_800;

@Injectable()
export class AuthService {
  private dummyHash?: Promise<string>;

  constructor(private readonly db: PrismaService) {}

  async current(req: Request, client: Prisma.TransactionClient = this.db) {
    const id = readToken(req);
    if (!id) throw new UnauthorizedException('Entre para continuar.');
    const session = await client.session.findUnique({
      where: { id },
      include: { user: { include: userRoles } },
    });
    if (!session?.user.active || session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Sessão ausente ou expirada.');
    }
    return session;
  }

  async authorize(
    req: Request,
    permission?: Permission,
    client?: Prisma.TransactionClient,
  ) {
    const session = await this.current(req, client);
    const granted = getPermissions(session.user);
    if (session.phase !== 'ACTIVE') {
      throw new UnauthorizedException('Conclua a autenticação.');
    }
    if (permission && !granted.includes(permission)) {
      throw new ForbiddenException('Permissão insuficiente.');
    }
    return {
      id: session.userId,
      name: session.user.name,
      login: session.user.login,
      permissions: granted,
      isSystemAdmin: session.user.roles.some(({ role }) => role.system),
      roles: session.user.roles.map(({ role }) => role.name),
    };
  }

  private async throttle(key: string, limit: number) {
    const [entry] = await this.db.$queryRaw<{ attempts: number }[]>`
      INSERT INTO "AccessAttempt" ("key", "attempts", "expiresAt")
      VALUES (${key}, 1, now() + interval '10 minutes')
      ON CONFLICT ("key") DO UPDATE SET
        "attempts" = CASE WHEN "AccessAttempt"."expiresAt" <= now() THEN 1
          ELSE LEAST("AccessAttempt"."attempts" + 1, ${limit + 1}) END,
        "expiresAt" = CASE WHEN "AccessAttempt"."expiresAt" <= now()
          THEN excluded."expiresAt" ELSE "AccessAttempt"."expiresAt" END
      RETURNING "attempts"
    `;
    if (entry.attempts > limit)
      throw new HttpException('Aguarde antes de tentar novamente.', 429);
  }

  private async issue(
    tx: Prisma.TransactionClient,
    userId: string,
    persistent: boolean,
  ) {
    const token = randomBytes(32).toString('base64url');
    const seconds = persistent ? rememberSessionSeconds : sessionSeconds;
    await tx.session.create({
      data: {
        id: digest(token),
        userId,
        phase: 'ACTIVE',
        expiresAt: new Date(Date.now() + seconds * 1000),
      },
    });
    return { token, seconds, phase: 'ACTIVE' as const, persistent };
  }

  async login(login: string, password: string, rememberMe = false) {
    await this.throttle('login', 120);
    await this.throttle('login:' + digest(login), 8);
    const user = await this.db.user.findUnique({ where: { login } });
    const credential =
      user?.passwordHash ?? (await (this.dummyHash ??= hash(randomBytes(32))));
    const valid = await verifyPassword(credential, password);
    if (!valid || !user?.active) {
      await this.db.auditEvent.create({
        data: { action: 'LOGIN_REJECTED', resource: 'session' },
      });
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    return this.db.$transaction(async (tx) => {
      await lockIdentity(tx);
      const current = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
      });
      if (!current.active || user.version !== current.version) {
        throw new UnauthorizedException('Usuário ou senha inválidos.');
      }
      await tx.session.deleteMany({
        where: {
          userId: user.id,
          OR: [
            { phase: { not: 'ACTIVE' } },
            { expiresAt: { lte: new Date() } },
          ],
        },
      });
      const issued = await this.issue(tx, user.id, rememberMe);
      await tx.accessAttempt.deleteMany({
        where: { key: 'login:' + digest(login) },
      });
      await tx.auditEvent.create({
        data: {
          actorId: user.id,
          action: 'LOGIN',
          resource: 'session',
        },
      });
      return issued;
    });
  }

  async logout(req: Request) {
    const id = readToken(req);
    if (!id) return;
    await this.db.$transaction(async (tx) => {
      await lockIdentity(tx);
      const session = await tx.session.findUnique({ where: { id } });
      if (!session) return;
      await tx.session.delete({ where: { id } });
      await tx.auditEvent.create({
        data: {
          actorId: session.userId,
          action: 'LOGOUT',
          resource: 'session',
        },
      });
    });
  }
}
