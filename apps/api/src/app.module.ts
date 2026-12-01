import { Module } from '@nestjs/common';
import { HealthModule } from './modules/health/health.module';
import { IdentityModule } from './modules/identity/identity.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';

@Module({ imports: [HealthModule, IdentityModule, WorkspaceModule] })
export class AppModule {}
