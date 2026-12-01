import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { parse } from '../identity/identity-security';
import { WorkspaceService, type WorkspaceGroupId } from './workspace.service';

const groupParamSchema = z.enum([
  'dashboard',
  'cadastros',
  'logistica',
  'financeiro',
  'relatorios',
  'seguranca',
]);

@Controller('workspace')
export class WorkspaceController {
  constructor(private readonly workspace: WorkspaceService) {}

  @Get('overview')
  overview(@Req() req: Request, @Query() query: unknown) {
    return this.workspace.getOverview(req, query);
  }

  @Get('modules/:group')
  moduleAccess(@Req() req: Request, @Param('group') group: string) {
    const parsed: WorkspaceGroupId = parse(groupParamSchema, group);
    return this.workspace.checkModuleAccess(req, parsed);
  }
}
