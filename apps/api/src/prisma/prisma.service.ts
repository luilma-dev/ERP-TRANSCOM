import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { readApiEnvironment } from '../config/environment';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const { databaseUrl } = readApiEnvironment();
    super({
      adapter: new PrismaPg({
        connectionString: databaseUrl,
        connectionTimeoutMillis: 3000,
        query_timeout: 3000,
      }),
    });
  }

  onModuleDestroy() {
    return this.$disconnect();
  }
}
