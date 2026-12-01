import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import type { Request } from 'express';
import { z } from 'zod';
import { Permission } from '../../generated/prisma/enums';
import type { Prisma } from '../../generated/prisma/client';

export const permissions = Object.values(Permission);
export const identityPermissions: Permission[] = [
  'USERS_READ',
  'USERS_WRITE',
  'ROLES_READ',
  'ROLES_WRITE',
  'AUDIT_READ',
];
export const roleName = z.string().trim().min(2).max(80);
export const loginName = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9._@+-]{2,119}$/);
export const newPassword = z.string().min(9).max(128);
export const personName = z.string().trim().min(2).max(120);
export const reason = z.string().trim().min(5).max(240);
export const person = z.object({
  login: loginName,
  name: personName,
  password: newPassword,
});

const maxAvatarBytes = 65_536;

export function decodeAvatarImage(base64: string) {
  const normalized = base64.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
    throw new BadRequestException('Formato de imagem inválido.');
  }
  const buffer = Buffer.from(normalized, 'base64');
  if (buffer.length === 0 || buffer.length > maxAvatarBytes) {
    throw new BadRequestException('Envie uma imagem de até 64 KB.');
  }
  const mime = detectImageMime(buffer);
  if (!mime) {
    throw new BadRequestException('Use uma imagem PNG, JPEG ou WebP válida.');
  }
  return { buffer, mime };
}

function detectImageMime(buffer: Buffer) {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new BadRequestException({
      code: 'INVALID_INPUT',
      message: 'Confira os campos e tente novamente.',
      fields: result.error.issues.map((issue) => issue.path.join('.')),
    });
  }
  return result.data;
}

export function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export function cookieName() {
  return process.env.NODE_ENV === 'production'
    ? '__Host-transcom'
    : 'transcom_session';
}

export function readToken(req: Request) {
  const prefix = cookieName() + '=';
  const value = req.headers.cookie
    ?.split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix))
    ?.slice(prefix.length);
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? digest(value) : '';
}

export function allowedOrigins() {
  const configured = process.env.AUTH_ORIGIN;
  if (configured) {
    const origin = new URL(configured);
    if (
      origin.origin !== configured ||
      !['https:', 'http:'].includes(origin.protocol) ||
      (process.env.NODE_ENV === 'production' && origin.protocol !== 'https:')
    ) {
      throw new Error('AUTH_ORIGIN deve conter a origem exata da interface.');
    }
    return [configured];
  }
  if (process.env.NODE_ENV === 'production')
    throw new Error('Defina AUTH_ORIGIN com HTTPS.');
  return ['http://127.0.0.1:3000', 'http://localhost:3000'];
}

export function checkOrigin(req: Request) {
  if (!req.headers.origin || !allowedOrigins().includes(req.headers.origin)) {
    throw new ForbiddenException('Origem da solicitação inválida.');
  }
}

export function encryptionKey() {
  const key = process.env.AUTH_MFA_KEY;
  if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
    throw new Error('Defina AUTH_MFA_KEY com 32 bytes em hexadecimal.');
  }
  return Buffer.from(key, 'hex');
}

export function encryptSecret(secret: string, userId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  cipher.setAAD(Buffer.from(userId));
  const encrypted = Buffer.concat([
    cipher.update(secret, 'utf8'),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), encrypted]
    .map((part) => part.toString('base64url'))
    .join('.');
}

export function decryptSecret(value: string, userId: string) {
  const [iv, tag, encrypted] = value
    .split('.')
    .map((part) => Buffer.from(part, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv);
  decipher.setAAD(Buffer.from(userId));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    'utf8',
  );
}

export async function lockIdentity(tx: Prisma.TransactionClient) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(27401)`;
}

export const userRoles = { roles: { include: { role: true } } } as const;

export function getPermissions(
  user: Prisma.UserGetPayload<{ include: typeof userRoles }>,
) {
  return [...new Set(user.roles.flatMap(({ role }) => role.permissions))];
}
