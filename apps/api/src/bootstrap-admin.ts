import { hash } from 'argon2';
import { loadLocalEnvironment } from './config/environment';
import { PrismaService } from './prisma/prisma.service';
import {
  lockIdentity,
  permissions,
  person,
} from './modules/identity/identity-security';

async function bootstrapAdmin() {
  loadLocalEnvironment();
  const input = person.safeParse({
    login: process.env.BOOTSTRAP_ADMIN_LOGIN,
    name: process.env.BOOTSTRAP_ADMIN_NAME,
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  });
  if (!input.success)
    throw new Error('Informe login, nome e senha de pelo menos 9 caracteres.');
  const db = new PrismaService();
  try {
    const passwordHash = await hash(input.data.password);
    await db.$transaction(async (tx) => {
      await lockIdentity(tx);
      if (await tx.user.count())
        throw new Error('A instalação já possui usuários.');
      const role = await tx.role.create({
        data: {
          name: 'Administrador do sistema',
          permissions,
          system: true,
        },
      });
      const user = await tx.user.create({
        data: {
          login: input.data.login,
          name: input.data.name,
          passwordHash,
          roles: { create: { roleId: role.id } },
        },
      });
      await tx.auditEvent.create({
        data: {
          action: 'ADMIN_BOOTSTRAPPED',
          resource: 'user',
          resourceId: user.id,
          reason: 'Inicialização da instalação',
        },
      });
    });
    console.info(
      'Conta inicial criada. Configure o autenticador no primeiro acesso.',
    );
  } finally {
    await db.$disconnect();
  }
}

void bootstrapAdmin().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Falha ao criar a conta inicial.',
  );
  process.exitCode = 1;
});
