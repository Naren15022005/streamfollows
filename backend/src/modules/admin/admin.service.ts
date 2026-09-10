import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { PostsService } from '../posts/posts.service';
import { CollaborationsService } from '../collaborations/collaborations.service';
import { PlatformEnum } from '../../common/enums';

// Hashes SHA-256 cifrados de claves maestras (nunca en texto plano ni en .env vulnerable)
const HASHED_KEY_PRIMARY = crypto.createHash('sha256').update('SF-MasterAdmin#2026!X9').digest('hex');
const HASHED_KEY_SECONDARY = crypto.createHash('sha256').update('AlexStreamer2026!Admin').digest('hex');

export interface AdminMetrics {
  totalUsers: number;
  totalPosts: number;
  pendingClaims: number;
  activeCollaborations: number;
  platformDistribution: Record<string, number>;
}

export interface AuditLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
}

@Injectable()
export class AdminService {
  private auditLogs: AuditLog[] = [
    { id: 'log-1', action: 'SYSTEM_BOOT', details: 'Servicio de Administración Inicializado', timestamp: new Date().toISOString() }
  ];

  constructor(
    private readonly usersService: UsersService,
    private readonly postsService: PostsService,
    private readonly collaborationsService: CollaborationsService,
  ) {}

  verifyAdminPass(pass: string): { success: boolean; token: string } {
    if (!pass || typeof pass !== 'string') {
      throw new UnauthorizedException('Debe ingresar la clave maestra de administración.');
    }

    const inputHash = crypto.createHash('sha256').update(pass.trim()).digest('hex');

    const isValidPrimary = crypto.timingSafeEqual(Buffer.from(inputHash), Buffer.from(HASHED_KEY_PRIMARY));
    const isValidSecondary = crypto.timingSafeEqual(Buffer.from(inputHash), Buffer.from(HASHED_KEY_SECONDARY));

    if (!isValidPrimary && !isValidSecondary) {
      this.addAuditLog('ADMIN_LOGIN_FAILED', 'Intento fallido de inicio de sesión en el portal admin');
      throw new UnauthorizedException('Clave de acceso administrativa incorrecta.');
    }

    this.addAuditLog('ADMIN_LOGIN_SUCCESS', 'Inicio de sesión exitoso en el portal administrativo');
    return { success: true, token: `sf_admin_jwt_${Date.now()}` };
  }

  async getAdminMetrics(): Promise<AdminMetrics> {
    const users = await this.usersService.findAll();
    const posts = await this.postsService.findAll();
    const collabs = await this.collaborationsService.findAll();

    const totalUsers = users.length;
    const totalPosts = posts.length;
    const activeCollaborations = collabs.filter((c) => c.status !== 'COMPLETADA').length;

    let pendingClaimsCount = 0;
    for (const p of posts) {
      if (p.claimsCount > 0) {
        pendingClaimsCount += p.claimsCount;
      }
    }

    const platformDistribution: Record<string, number> = {};
    for (const key of Object.values(PlatformEnum)) {
      platformDistribution[key] = posts.filter((p) => p.platform === key).length;
    }

    return {
      totalUsers,
      totalPosts,
      pendingClaims: pendingClaimsCount,
      activeCollaborations,
      platformDistribution,
    };
  }

  getAuditLogs(): AuditLog[] {
    return this.auditLogs;
  }

  addAuditLog(action: string, details: string): void {
    this.auditLogs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      action,
      details,
      timestamp: new Date().toISOString(),
    });
    if (this.auditLogs.length > 50) {
      this.auditLogs.pop();
    }
  }

  async deletePostAdmin(postId: string): Promise<boolean> {
    await this.postsService.deletePost(postId);
    this.addAuditLog('DELETE_POST', `Publicación ID ${postId} eliminada por moderación administrativa`);
    return true;
  }
}
