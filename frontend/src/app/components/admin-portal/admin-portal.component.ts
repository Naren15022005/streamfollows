import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StreamfollowsService } from '../../services/streamfollows.service';
import { UserProfile, Post, AdminMetrics, AuditLog, PlatformEnum } from '../../models/streamfollows.models';

@Component({
  selector: 'app-admin-portal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-portal.component.html',
  styleUrls: ['./admin-portal.component.css']
})
export class AdminPortalComponent implements OnInit, OnDestroy {
  isAuth = false;
  adminPass = '';
  loginError = '';
  activeSubTab: 'DASHBOARD' | 'USERS' | 'NETWORKS' | 'POSTS' | 'LOGS' = 'USERS';

  metrics: AdminMetrics | null = null;
  users: UserProfile[] = [];
  posts: Post[] = [];
  auditLogs: AuditLog[] = [];

  userSearch = '';
  postSearch = '';
  networkSearch = '';
  selectedNetworkFilter = 'ALL';

  toastMsg: string | null = null;
  isRefreshing = false;
  private autoRefreshTimer: any = null;
  private broadcastChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('sf_live_sync') : null;

  availablePlatforms = [
    { key: 'ALL', label: 'Todas las Redes', icon: 'fa-solid fa-globe' },
    { key: PlatformEnum.KICK, label: 'Kick', icon: 'fa-solid fa-bolt' },
    { key: PlatformEnum.TWITCH, label: 'Twitch', icon: 'fa-brands fa-twitch' },
    { key: PlatformEnum.YOUTUBE, label: 'YouTube', icon: 'fa-brands fa-youtube' },
    { key: PlatformEnum.TIKTOK, label: 'TikTok', icon: 'fa-brands fa-tiktok' },
    { key: PlatformEnum.INSTAGRAM, label: 'Instagram', icon: 'fa-brands fa-instagram' },
    { key: PlatformEnum.FACEBOOK, label: 'Facebook', icon: 'fa-brands fa-facebook' },
    { key: PlatformEnum.X, label: 'X (Twitter)', icon: 'fa-brands fa-x-twitter' },
    { key: PlatformEnum.DISCORD, label: 'Discord', icon: 'fa-brands fa-discord' }
  ];

  constructor(
    private sfService: StreamfollowsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const token = localStorage.getItem('sf_admin_token');
    if (token) {
      this.isAuth = true;
      this.initAdminSession();
    } else {
      this.isAuth = false;
    }

    this.sfService.userRegistered$.subscribe((newUser: UserProfile) => {
      this.handleIncomingUser(newUser);
    });

    this.sfService.dataUpdated$.subscribe(() => {
      if (this.isAuth) {
        this.loadAllData();
      }
    });

    if (this.broadcastChannel) {
      this.broadcastChannel.onmessage = (event) => {
        if (event.data?.type === 'USER_REGISTERED' && event.data?.user) {
          this.handleIncomingUser(event.data.user);
        } else if (event.data?.type === 'DATA_CHANGED') {
          if (this.isAuth) this.loadAllData();
        }
      };
    }
  }

  private initAdminSession(): void {
    const cached = this.sfService.getCachedUsers();
    if (cached && cached.length) {
      this.users = [...cached];
      this.cdr.detectChanges();
    }
    this.loadAllData();
    this.startAutoRefresh();
  }

  private handleIncomingUser(newUser: UserProfile): void {
    if (!newUser || !newUser.id) return;
    const idx = this.users.findIndex((u) => u.id === newUser.id);
    if (idx >= 0) {
      this.users[idx] = newUser;
    } else {
      this.users = [newUser, ...this.users];
      if (this.metrics) {
        this.metrics.totalUsers += 1;
      }
      this.showToast(`⚡ Conexión En Vivo: ¡Nuevo usuario @${newUser.username} registrado en 0ms!`);
    }
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    if (this.autoRefreshTimer) {
      clearInterval(this.autoRefreshTimer);
    }
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
    }
  }

  startAutoRefresh(): void {
    if (this.autoRefreshTimer) clearInterval(this.autoRefreshTimer);
    this.autoRefreshTimer = setInterval(() => {
      if (this.isAuth) {
        this.loadAllData();
      }
    }, 2000);
  }

  refreshData(): void {
    this.isRefreshing = true;
    this.loadAllData();
    setTimeout(() => {
      this.isRefreshing = false;
      this.cdr.detectChanges();
    }, 600);
  }

  onLogin(): void {
    this.loginError = '';
    if (!this.adminPass || !this.adminPass.trim()) {
      this.loginError = 'Debe ingresar la clave maestra de administración.';
      this.cdr.detectChanges();
      return;
    }

    this.sfService.adminLogin(this.adminPass.trim()).subscribe({
      next: (res: { success: boolean; token: string }) => {
        if (res.success) {
          this.isAuth = true;
          localStorage.setItem('sf_admin_token', res.token);
          this.initAdminSession();
          this.showToast('¡Autenticado con éxito en el Portal de Administración!');
        } else {
          this.loginError = 'Clave de administración incorrecta.';
          this.isAuth = false;
        }
        this.cdr.detectChanges();
      },
      error: (err: { error?: { message?: string } }) => {
        this.loginError = err?.error?.message || 'Clave de administración inválida.';
        this.isAuth = false;
        this.cdr.detectChanges();
      }
    });
  }

  logoutAdmin(): void {
    if (this.autoRefreshTimer) clearInterval(this.autoRefreshTimer);
    localStorage.removeItem('sf_admin_token');
    this.isAuth = false;
    this.adminPass = '';
    this.cdr.detectChanges();
  }

  setSubTab(tab: 'DASHBOARD' | 'USERS' | 'NETWORKS' | 'POSTS' | 'LOGS'): void {
    this.activeSubTab = tab;
    this.userSearch = '';
    this.postSearch = '';
    this.networkSearch = '';
    this.loadAllData();
    this.cdr.detectChanges();
  }

  loadAllData(): void {
    this.loadMetrics();
    this.loadUsers();
    this.loadPosts();
    this.loadLogs();
  }

  loadMetrics(): void {
    this.sfService.getAdminMetrics().subscribe({
      next: (m: AdminMetrics) => {
        if (m) {
          this.metrics = m;
          this.cdr.detectChanges();
        }
      },
      error: () => {}
    });
  }

  loadUsers(): void {
    const cached = this.sfService.getCachedUsers();
    if (cached && cached.length && (!this.users || this.users.length === 0)) {
      this.users = [...cached];
      this.cdr.detectChanges();
    }

    this.sfService.getAllUsers().subscribe({
      next: (u: UserProfile[]) => {
        if (u && Array.isArray(u) && u.length > 0) {
          this.users = u;
          this.cdr.detectChanges();
        }
      },
      error: () => {}
    });
  }

  loadPosts(): void {
    this.sfService.getPosts().subscribe({
      next: (p: Post[]) => {
        if (p && Array.isArray(p)) {
          this.posts = p;
          this.cdr.detectChanges();
        }
      },
      error: () => {}
    });
  }

  loadLogs(): void {
    this.sfService.getAdminAuditLogs().subscribe({
      next: (logs: AuditLog[]) => {
        if (logs && Array.isArray(logs)) {
          this.auditLogs = logs;
          this.cdr.detectChanges();
        }
      },
      error: () => {}
    });
  }

  filteredUsers(): UserProfile[] {
    const q = (this.userSearch || '').trim().toLowerCase();
    if (!q) return this.users;
    return this.users.filter(
      (u) => u.username?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.displayName?.toLowerCase().includes(q)
    );
  }

  filteredUsersForNetworks(): UserProfile[] {
    const q = (this.networkSearch || '').trim().toLowerCase();
    let result = this.users;

    if (this.selectedNetworkFilter !== 'ALL') {
      result = result.filter(
        (u) => u.socialLinks && u.socialLinks.some((l) => l?.platform && l.platform.toUpperCase() === this.selectedNetworkFilter.toUpperCase())
      );
    }

    if (q) {
      result = result.filter(
        (u) => 
          u.username?.toLowerCase().includes(q) || 
          u.displayName?.toLowerCase().includes(q) || 
          u.socialLinks?.some((l) => (l?.handle && l.handle.toLowerCase().includes(q)) || (l?.url && l.url.toLowerCase().includes(q)))
      );
    }

    return result;
  }

  filteredPosts(): Post[] {
    const q = (this.postSearch || '').trim().toLowerCase();
    if (!q) return this.posts;
    return this.posts.filter(
      (p) => p.title?.toLowerCase().includes(q) || p.content?.toLowerCase().includes(q) || p.authorUsername?.toLowerCase().includes(q)
    );
  }

  deleteUser(user: UserProfile): void {
    if (!confirm(`¿Eliminar/Banear permanentemente al usuario @${user.username}?`)) return;
    const previousUsers = [...this.users];
    this.users = this.users.filter((u) => u.id !== user.id);
    this.showToast(`Usuario @${user.username} eliminado.`);
    if (this.metrics) {
      this.metrics.totalUsers = Math.max(0, this.metrics.totalUsers - 1);
    }
    this.cdr.detectChanges();

    this.sfService.deleteUser(user.id).subscribe({
      next: () => {},
      error: () => {
        this.users = previousUsers;
        this.showToast('Error al eliminar usuario.');
        this.cdr.detectChanges();
      }
    });
  }

  deletePost(post: Post): void {
    if (!confirm(`¿Eliminar la publicación "${post.title || post.content.substring(0, 30)}"?`)) return;
    const previousPosts = [...this.posts];
    this.posts = this.posts.filter((p) => p.id !== post.id);
    this.showToast('Publicación eliminada por moderación.');
    if (this.metrics) {
      this.metrics.totalPosts = Math.max(0, this.metrics.totalPosts - 1);
    }
    this.cdr.detectChanges();

    this.sfService.deletePostAdmin(post.id).subscribe({
      next: () => {},
      error: () => {
        this.posts = previousPosts;
        this.showToast('Error al eliminar publicación.');
        this.cdr.detectChanges();
      }
    });
  }

  showToast(msg: string): void {
    this.toastMsg = msg;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.toastMsg = null;
      this.cdr.detectChanges();
    }, 4000);
  }

  getPlatformKeys(): string[] {
    if (!this.metrics || !this.metrics.platformDistribution) return [];
    return Object.keys(this.metrics.platformDistribution);
  }

  getTotalSocialLinks(): number {
    return this.users.reduce((sum, u) => sum + (u.socialLinks ? u.socialLinks.length : 0), 0);
  }

  getVerifiedSocialLinksCount(): number {
    return this.users.reduce(
      (sum, u) => sum + (u.socialLinks ? u.socialLinks.filter((l) => l.verified).length : 0),
      0
    );
  }

  setNetworkFilter(platformKey: string): void {
    this.selectedNetworkFilter = platformKey;
    this.cdr.detectChanges();
  }

  toggleVerifyUserSocial(user: UserProfile, socialIndex: number): void {
    if (!user.socialLinks || !user.socialLinks[socialIndex]) return;
    const link = user.socialLinks[socialIndex];
    link.verified = !link.verified;
    
    this.showToast(`Estado de verificación de ${link.platform} para @${user.username} actualizado a ${link.verified ? 'VERIFICADO' : 'PENDIENTE'}.`);
    this.cdr.detectChanges();

    this.sfService.updateProfile(user.id, { socialLinks: user.socialLinks }).subscribe({
      next: () => {},
      error: () => {
        link.verified = !link.verified;
        this.showToast('Error al actualizar verificación.');
        this.cdr.detectChanges();
      }
    });
  }

  getSocialIconClass(platform: string): string {
    const p = (platform || '').toUpperCase();
    if (p.includes('KICK')) return 'fa-solid fa-bolt text-emerald';
    if (p.includes('TWITCH')) return 'fa-brands fa-twitch text-purple';
    if (p.includes('YOUTUBE')) return 'fa-brands fa-youtube text-red';
    if (p.includes('TIKTOK')) return 'fa-brands fa-tiktok text-cyan';
    if (p.includes('INSTAGRAM')) return 'fa-brands fa-instagram text-pink';
    if (p.includes('FACEBOOK')) return 'fa-brands fa-facebook text-blue';
    if (p.includes('X') || p.includes('TWITTER')) return 'fa-brands fa-x-twitter text-slate';
    if (p.includes('DISCORD')) return 'fa-brands fa-discord text-indigo';
    return 'fa-solid fa-link';
  }
}
