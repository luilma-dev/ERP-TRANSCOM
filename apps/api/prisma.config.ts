import { defineConfig } from 'prisma/config';
import { loadLocalEnvironment } from './src/config/environment';

loadLocalEnvironment();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL },
});
