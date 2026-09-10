import { Controller, Get, Post, Delete, Body, Param } from '@nestjs/common';
import { AdminService, AdminMetrics, AuditLog } from './admin.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('login')
  login(@Body() body: any): { success: boolean; token: string } {
    const key = typeof body === 'string' ? body : (body?.key || body?.password || body?.pass || '');
    return this.adminService.verifyAdminPass(key);
  }

  @Get('metrics')
  async getMetrics(): Promise<AdminMetrics> {
    return await this.adminService.getAdminMetrics();
  }

  @Get('audit-logs')
  getAuditLogs(): AuditLog[] {
    return this.adminService.getAuditLogs();
  }

  @Delete('posts/:id')
  async deletePost(@Param('id') id: string): Promise<{ success: boolean }> {
    const success = await this.adminService.deletePostAdmin(id);
    return { success };
  }
}
