import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthService } from './auth.service';
import { IdentityController } from './identity.controller';

@Module({
  imports: [PrismaModule],
  providers: [AuthService],
  controllers: [IdentityController],
  exports: [AuthService],
})
export class IdentityModule {}
