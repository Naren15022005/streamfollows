import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StreamfollowsService } from './services/streamfollows.service';
import { 
  Post, 
  UserProfile, 
  Comment, 
  Collaboration, 
  CreatorEvent, 
  PlatformEnum, 
  PostTypeEnum, 
  CampaignTypeEnum, 
  ActionTypeEnum, 
  RoleNeededEnum, 
  CreatorLevelEnum,
  SupportClaim,
  SocialLink,
  PostDraft,
  PostMedia
} from './models/streamfollows.models';

import { HeaderComponent } from './components/header/header.component';
import { SidebarDiscoveryComponent } from './components/sidebar-discovery/sidebar-discovery.component';
import { MediaPickerComponent } from './components/media-picker/media-picker.component';
import { CollabModalComponent } from './components/collab-modal/collab-modal.component';
import { LandingHeroComponent } from './components/landing-hero/landing-hero.component';
import { AuthModalComponent, AuthFormData } from './components/auth-modal/auth-modal.component';
import { AdminPortalComponent } from './components/admin-portal/admin-portal.component';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, 
    FormsModule,
    HeaderComponent,
    SidebarDiscoveryComponent,
    MediaPickerComponent,
    CollabModalComponent,
    LandingHeroComponent,
    AuthModalComponent,
    AdminPortalComponent
  ],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent implements OnInit {
  title = 'Streamfollows';
  currentUser!: UserProfile;
  posts: Post[] = [];
  collaborations: Collaboration[] = [];
  allCollaborations: Collaboration[] = [];
  events: CreatorEvent[] = [];
  leaderboard: UserProfile[] = [];
  matchmakingList: UserProfile[] = [];
  
  PlatformEnum = PlatformEnum;
  PostTypeEnum = PostTypeEnum;
  CampaignTypeEnum = CampaignTypeEnum;
  ActionTypeEnum = ActionTypeEnum;
  RoleNeededEnum = RoleNeededEnum;
  CreatorLevelEnum = CreatorLevelEnum;

  // Navigation Page State
  isLoggedIn = false;
  currentPage: 'HOME' | 'COMMUNITY' = 'HOME';
  showAuthModal = false;
  authMode: 'LOGIN' | 'REGISTER' = 'REGISTER';

  activeTab: 'FEED' | 'COLLABORATIONS' | 'EVENTS' | 'PLATFORMS' | 'PROFILE' | 'ADMIN' = 'FEED';
  selectedPlatform: PlatformEnum = PlatformEnum.ALL;
  bannerExpanded = false;

postDraft: PostDraft = { content: '', imageUrl: '', videoUrl: '', documentName: '', documentUrl: '', targetLink: '', poll: null, media: [] };
  feedComposerExpanded = false;
  feedShowLink = false;
  feedShowPicker = false;
  feedMenuOpen = false;
  feedPollOpen = false;
  showCollabModal = false;
  newCollab = {
    title: '',
    description: '',
    roleNeeded: RoleNeededEnum.EDITOR,
    category: ''
  };

  selectedCollabRole: RoleNeededEnum | 'ALL' = 'ALL';
  selectedCollabStatus: string = 'ALL';

  activeComments: { [key: string]: Comment[] } = {};
  newCommentText: { [key: string]: string } = {};
  commentMedia: { [key: string]: PostMedia } = {};
  showCommentPicker: { [key: string]: boolean } = {};
  toastMessage: string | null = null;
  toastHiding = false;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private toastHideTimer: ReturnType<typeof setTimeout> | null = null;

  platformCards = [
    { key: PlatformEnum.TWITCH, label: 'Twitch', icon: 'fa-brands fa-twitch', accent: '#9146ff', desc: 'Streaming en vivo de juegos, creatividad y conversación.' },
    { key: PlatformEnum.KICK, label: 'Kick', icon: 'icon-kick', accent: '#53fc18', desc: 'La plataforma que está revolucionando el streaming.' },
    { key: PlatformEnum.YOUTUBE, label: 'YouTube', icon: 'fa-brands fa-youtube', accent: '#ff0000', desc: 'Videos, Shorts y directos para todos los nichos.' },
    { key: PlatformEnum.TIKTOK, label: 'TikTok', icon: 'fa-brands fa-tiktok', accent: '#fe2c55', desc: 'Clips verticales virales y crecimiento acelerado.' },
    { key: PlatformEnum.INSTAGRAM, label: 'Instagram', icon: 'fa-brands fa-instagram', accent: '#e1306c', desc: 'Reels, historias y comunidad visual.' },
    { key: PlatformEnum.FACEBOOK, label: 'Facebook', icon: 'fa-brands fa-facebook', accent: '#1877f2', desc: 'Grupos, páginas y directos para comunidades.' },
    { key: PlatformEnum.X, label: 'X', icon: 'fa-brands fa-x-twitter', accent: '#e7e9ea', desc: 'El hub de conversación y anuncios de la industria.' },
    { key: PlatformEnum.DISCORD, label: 'Discord', icon: 'fa-brands fa-discord', accent: '#5865f2', desc: 'Servidores y comunidades cercanas de creadores.' },
  ];

  allPosts: Post[] = [];

  collabStatuses = [
    { key: 'ABIERTA', label: 'Abiertas', icon: 'fa-circle' },
    { key: 'EN_PROCESO', label: 'En Proceso', icon: 'fa-hourglass-half' },
    { key: 'COMPLETADA', label: 'Completadas', icon: 'fa-check' },
  ];

  collabRolesList: RoleNeededEnum[] = [
    RoleNeededEnum.EDITOR,
    RoleNeededEnum.DISENADOR,
    RoleNeededEnum.STREAMER_PARTNER,
    RoleNeededEnum.PROGRAMADOR,
    RoleNeededEnum.NARRADOR,
    RoleNeededEnum.MODERADOR,
  ];

  showEditProfile = false;
  profileEdit = {
    displayName: '',
    bio: ''
  };

  addingSocial = false;
  newSocialUrl = '';

  showNichePicker = false;
  pickerSelected: string[] = [];

  profileTab: 'SOCIALS' | 'NICHE' | 'POSTS' | 'COLLABS' = 'SOCIALS';

  setProfileTab(tab: 'SOCIALS' | 'NICHE' | 'POSTS' | 'COLLABS'): void {
    this.profileTab = tab;
  }

  nicheCatalog = [
    { key: 'Counter-Strike 2', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/730/library_600x900.jpg' },
    { key: 'Dota 2', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/570/library_600x900.jpg' },
    { key: 'Team Fortress 2', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/440/library_600x900.jpg' },
    { key: 'PUBG', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/578080/library_600x900.jpg' },
    { key: 'Apex Legends', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1172470/library_600x900.jpg' },
    { key: 'GTA V', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/271590/library_600x900.jpg' },
    { key: 'Red Dead Redemption 2', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1174180/library_600x900.jpg' },
    { key: 'Cyberpunk 2077', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1091500/library_600x900.jpg' },
    { key: 'Elden Ring', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/library_600x900.jpg' },
    { key: 'The Witcher 3', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/292030/library_600x900.jpg' },
    { key: 'Baldur\'s Gate 3', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1086940/library_600x900.jpg' },
    { key: 'God of War', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1593500/library_600x900.jpg' },
    { key: 'Hades', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/library_600x900.jpg' },
    { key: 'Terraria', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/105600/library_600x900.jpg' },
    { key: 'Stardew Valley', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/413150/library_600x900.jpg' },
    { key: 'Rocket League', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/252950/library_600x900.jpg' },
    { key: 'Overwatch 2', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/2357570/library_600x900.jpg' },
    { key: 'Fall Guys', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1097150/library_600x900.jpg' },
    { key: 'Among Us', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/945360/library_600x900.jpg' },
    { key: 'Lethal Company', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1966720/library_600x900.jpg' },
    { key: 'Phasmophobia', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/739630/library_600x900.jpg' },
    { key: 'Rainbow Six Siege', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/359550/library_600x900.jpg' },
    { key: 'Dead by Daylight', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/381210/library_600x900.jpg' },
    { key: 'Rust', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/252490/library_600x900.jpg' },
    { key: 'ARK: Survival Evolved', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/346110/library_600x900.jpg' },
    { key: 'DayZ', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/221100/library_600x900.jpg' },
    { key: 'Sea of Thieves', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1172620/library_600x900.jpg' },
    { key: 'It Takes Two', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1426210/library_600x900.jpg' },
    { key: 'Palworld', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1623730/library_600x900.jpg' },
    { key: 'Helldivers 2', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/553850/library_600x900.jpg' },
    { key: 'Deep Rock Galactic', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/548430/library_600x900.jpg' },
    { key: 'Left 4 Dead 2', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/550/library_600x900.jpg' },
    { key: 'Portal 2', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/620/library_600x900.jpg' },
    { key: 'Civilization VI', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/289070/library_600x900.jpg' },
    { key: 'Cities: Skylines', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/255710/library_600x900.jpg' },
    { key: 'Factorio', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/427520/library_600x900.jpg' },
    { key: 'Skyrim', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/489830/library_600x900.jpg' },
    { key: 'No Man\'s Sky', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/275850/library_600x900.jpg' },
    { key: 'Subnautica', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/264710/library_600x900.jpg' },
    { key: 'Ori and the Will of the Wisps', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1057090/library_600x900.jpg' },
    { key: 'Hollow Knight', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/367520/library_600x900.jpg' },
    { key: 'Celeste', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/504230/library_600x900.jpg' },
    { key: 'Cuphead', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/268910/library_600x900.jpg' },
    { key: 'Undertale', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/391540/library_600x900.jpg' },
    { key: 'Dead Cells', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/588650/library_600x900.jpg' },
    { key: 'Slay the Spire', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/646570/library_600x900.jpg' },
    { key: 'Vampire Survivors', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1794680/library_600x900.jpg' },
    { key: 'Hearts of Iron IV', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/394360/library_600x900.jpg' },
    { key: 'Europa Universalis IV', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/236850/library_600x900.jpg' },
    { key: 'Age of Empires II', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/813780/library_600x900.jpg' },
    { key: 'Age of Empires IV', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1466860/library_600x900.jpg' },
    { key: 'Total War: Warhammer III', cover: 'https://cdn.cloudflare.steamstatic.com/steam/apps/1142710/library_600x900.jpg' },
  ];

  profilePlatforms = [
    { key: PlatformEnum.KICK, label: 'Kick' },
    { key: PlatformEnum.TWITCH, label: 'Twitch' },
    { key: PlatformEnum.YOUTUBE, label: 'YouTube' },
    { key: PlatformEnum.TIKTOK, label: 'TikTok' },
    { key: PlatformEnum.INSTAGRAM, label: 'Instagram' },
    { key: PlatformEnum.FACEBOOK, label: 'Facebook' },
    { key: PlatformEnum.X, label: 'X' },
    { key: PlatformEnum.DISCORD, label: 'Discord' },
  ];

  constructor(
    private sfService: StreamfollowsService, 
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.restoreSession();

    const savedPage = localStorage.getItem('sf_current_page');
    if (savedPage === 'COMMUNITY') {
      this.currentPage = 'COMMUNITY';
    }

    const savedTab = localStorage.getItem('sf_active_tab');
    const validTabs = ['FEED', 'COLLABORATIONS', 'EVENTS', 'PLATFORMS', 'PROFILE'];
    if (savedTab && validTabs.includes(savedTab)) {
      if (savedTab === 'PROFILE') {
        this.activeTab = this.isLoggedIn ? 'PROFILE' : 'FEED';
      } else {
        this.activeTab = savedTab as typeof this.activeTab;
      }
    }

    if (window.location.pathname.includes('/admin')) {
      this.activeTab = 'ADMIN';
      this.currentPage = 'COMMUNITY';
    }

    // Single subscription that handles both user and data updates
    this.sfService.currentUser$.subscribe((user: UserProfile) => {
      this.currentUser = user;
      if (user?.id) {
        this.loadMatchmaking(user.id);
      }
    });

    this.sfService.dataUpdated$.subscribe(() => {
      this.loadPosts();
      this.loadAllPosts();
      this.loadCollaborations();
      this.loadAllCollaborations();
      this.loadEvents();
      this.loadLeaderboard();
    });

    // Cargas iniciales - optimizadas para OnPush
    this.loadPosts();
    this.loadAllPosts();
    this.loadCollaborations();
    this.loadAllCollaborations();
    this.loadEvents();
    this.loadLeaderboard();
    this.validateStoredSession();
  }

  private persistSession(): void {
    localStorage.setItem('sf_session_user', JSON.stringify(this.currentUser));
  }

  private restoreSession(): void {
    const savedUser = localStorage.getItem('sf_session_user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser) as UserProfile;
        this.isLoggedIn = true;
        this.currentUser = user;
        this.sfService.setCurrentUser(user);
        return;
      } catch {
        localStorage.removeItem('sf_session_user');
      }
    }
    // Si no hay sesión guardada, usar el usuario por defecto del servicio
    const defaultUser = this.sfService.getCurrentUser();
    if (defaultUser?.id) {
      this.isLoggedIn = true;
      this.currentUser = defaultUser;
      this.sfService.setCurrentUser(defaultUser);
    }
  }

  /** Si la sesión guardada ya no existe en el backend (p. ej. tras reiniciarlo),
   *  se limpia localmente y se pide un registro/login real. */
  private validateStoredSession(): void {
    const savedUser = localStorage.getItem('sf_session_user');
    if (!savedUser) {
      return;
    }
    try {
      const user = JSON.parse(savedUser) as UserProfile;
      if (!user.id) {
        localStorage.removeItem('sf_session_user');
        this.isLoggedIn = false;
        return;
      }
      this.sfService.getUserById(user.id).subscribe({
        next: (serverUser: UserProfile) => {
          if (serverUser) {
            this.currentUser = serverUser;
            this.sfService.setCurrentUser(serverUser);
            this.persistSession();
          }
        },
        error: () => {
          this.isLoggedIn = false;
          localStorage.removeItem('sf_session_user');
          this.openAuth('REGISTER');
          this.showToast('Tu sesión ya no existe en el servidor. Regístrate de nuevo para publicar e interactuar.');
        }
      });
    } catch {
      localStorage.removeItem('sf_session_user');
      this.isLoggedIn = false;
    }
  }

  loadPosts(): void {
    const cached = this.sfService.getCachedPosts();
    if (cached && cached.length && (!this.posts || this.posts.length === 0)) {
      this.posts = cached;
    }

    this.sfService.getPosts(this.selectedPlatform).subscribe({
      next: (data: Post[]) => {
        if (data && Array.isArray(data)) {
          this.posts = data;
        }
      },
      error: () => this.warnBackendUnavailable()
    });
  }

  loadAllPosts(): void {
    const cached = this.sfService.getCachedPosts();
    if (cached && cached.length && (!this.allPosts || this.allPosts.length === 0)) {
      this.allPosts = cached;
    }

    this.sfService.getPosts().subscribe({
      next: (data: Post[]) => {
        if (data && Array.isArray(data)) {
          this.allPosts = data;
        }
      },
      error: () => this.warnBackendUnavailable()
    });
  }

  private backendWarningShown = false;

  private warnBackendUnavailable(): void {
    if (this.backendWarningShown) {
      return;
    }
    this.backendWarningShown = true;
    this.showToast('No pudimos conectarnos con el servidor. Verifica que el backend esté activo.');
    setTimeout(() => {
      this.backendWarningShown = false;
    }, 10000);
  }

  countPostsByPlatform(platform: PlatformEnum): number {
    return this.allPosts.filter((p) => p.platform === platform).length;
  }

  explorePlatform(platform: PlatformEnum): void {
    this.filterByPlatform(platform);
    this.setTab('FEED');
  }

  loadCollaborations(): void {
    const cached = this.sfService.getCachedCollabs();
    if (cached && cached.length && (!this.collaborations || this.collaborations.length === 0)) {
      this.collaborations = cached;
    }

    const role = this.selectedCollabRole === 'ALL' ? undefined : this.selectedCollabRole;
    const status = this.selectedCollabStatus === 'ALL' ? undefined : this.selectedCollabStatus;
    this.sfService.getCollaborations(role, status).subscribe({
      next: (data: Collaboration[]) => {
        if (data && Array.isArray(data)) {
          this.collaborations = data;
        }
      },
      error: () => this.warnBackendUnavailable()
    });
  }

  loadAllCollaborations(): void {
    const cached = this.sfService.getCachedCollabs();
    if (cached && cached.length && (!this.allCollaborations || this.allCollaborations.length === 0)) {
      this.allCollaborations = cached;
    }

    this.sfService.getCollaborations().subscribe({
      next: (data: Collaboration[]) => {
        if (data && Array.isArray(data)) {
          this.allCollaborations = data;
        }
      },
      error: () => this.warnBackendUnavailable()
    });
  }

  hasCollabFilters(): boolean {
    return this.selectedCollabRole !== 'ALL' || this.selectedCollabStatus !== 'ALL';
  }

  resetCollabFilters(): void {
    this.selectedCollabRole = 'ALL';
    this.selectedCollabStatus = 'ALL';
    this.loadCollaborations();
  }

  pendingClaims: SupportClaim[] = [];

  loadPendingClaims(): void {
    if (!this.currentUser || !this.currentUser.id) return;
    this.sfService.getPendingClaims(this.currentUser.id).subscribe({
      next: (claims: SupportClaim[]) => {
        this.pendingClaims = claims;
      },
      error: () => {}
    });
  }

  verifyClaimAction(claim: SupportClaim, approve: boolean): void {
    this.sfService.verifyClaim(claim.id, approve).subscribe({
      next: () => {
        this.pendingClaims = this.pendingClaims.filter((c) => c.id !== claim.id);
        if (approve) {
          this.showToast('¡Solicitud de apoyo aprobada! Apoyo confirmado.');
        } else {
          this.showToast('Solicitud de apoyo rechazada.');
        }
      },
      error: () => {
        this.showToast('No se pudo verificar la solicitud de apoyo.');
      }
    });
  }

  adminUsersList: UserProfile[] = [];
  adminSearchQuery = '';

  loadAdminUsers(): void {
    this.sfService.getAllUsers().subscribe({
      next: (users: UserProfile[]) => {
        this.adminUsersList = users;
      },
      error: () => this.showToast('No se pudieron cargar los usuarios.')
    });
  }

  filteredAdminUsers(): UserProfile[] {
    const q = this.adminSearchQuery.trim().toLowerCase();
    if (!q) return this.adminUsersList;
    return this.adminUsersList.filter(
      (u) => u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.displayName && u.displayName.toLowerCase().includes(q))
    );
  }

  adminDeleteUser(user: UserProfile): void {
    if (!confirm(`¿Estás seguro de banear/eliminar al usuario @${user.username}? Esta acción no se puede deshacer.`)) {
      return;
    }
    this.sfService.deleteUser(user.id).subscribe({
      next: () => {
        this.adminUsersList = this.adminUsersList.filter((u) => u.id !== user.id);
        this.showToast(`Usuario @${user.username} eliminado del sistema.`);
      },
      error: () => this.showToast('No se pudo eliminar el usuario.')
    });
  }

  loadEvents(): void {
    const cached = this.sfService.getCachedEvents();
    if (cached && cached.length && (!this.events || this.events.length === 0)) {
      this.events = cached;
    }

    this.sfService.getEvents().subscribe({
      next: (data: CreatorEvent[]) => {
        if (data && Array.isArray(data)) {
          this.events = data;
        }
      },
      error: () => this.warnBackendUnavailable()
    });
  }

  loadLeaderboard(): void {
    this.sfService.getLeaderboard().subscribe({
      next: (data: UserProfile[]) => {
        if (data && Array.isArray(data)) {
          this.leaderboard = data;
        }
      },
      error: () => this.warnBackendUnavailable()
    });
  }

  loadMatchmaking(userId: string): void {
    this.sfService.getMatchmakingRecommendations(userId).subscribe({
      next: (data: UserProfile[]) => {
        this.matchmakingList = data;
      },
      error: () => this.warnBackendUnavailable()
    });
  }

  openAuth(mode: 'LOGIN' | 'REGISTER' = 'REGISTER'): void {
    this.authMode = mode;
    this.showAuthModal = true;
  }

  closeAuth(): void {
    this.showAuthModal = false;
  }

  handleAuthenticate(event: { mode: 'LOGIN' | 'REGISTER'; data: AuthFormData }): void {
    const username = (event.data.username || '').trim();
    if (!username) return;

    // 1. Crear instantáneamente el perfil de usuario optimista (0ms de retardo)
    const instantUser: UserProfile = {
      id: `usr-${Date.now()}`,
      username: username,
      displayName: username,
      email: `${username.toLowerCase()}@streamfollows.app`,
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}`,
      bio: 'Creador apasionado en Streamfollows',
      country: 'Internacional',
      languages: ['Español'],
      categories: ['Gaming', 'General'],
      tier: CreatorLevelEnum.NIVEL_1_NUEVO,
      socialLinks: [],
      metrics: {
        followersCount: 0,
        avgViews: 0,
        avgLiveViewers: 0,
        videosCount: 0,
        publishFrequency: 'Nuevo',
        timeOnPlatformDays: 1
      },
      achievements: [],
      createdAt: new Date().toISOString()
    };

    // 2. Aplicar sesión y cerrar el modal de inmediato (0ms)
    this.applySession(instantUser);

    // 3. Sincronizar en segundo plano de forma transparente con el backend
    if (event.mode === 'REGISTER') {
      this.sfService.register({
        username,
        email: `${username.toLowerCase()}@streamfollows.app`
      }).subscribe({
        next: (res: { user: UserProfile; token: string }) => {
          if (res?.user) {
            this.currentUser = res.user;
            this.sfService.setCurrentUser(res.user);
            this.persistSession();
          }
        },
        error: () => {}
      });
    } else {
      this.sfService.login(username).subscribe({
        next: (res: { user: UserProfile; token: string }) => {
          if (res?.user) {
            this.currentUser = res.user;
            this.sfService.setCurrentUser(res.user);
            this.persistSession();
          }
        },
        error: () => {}
      });
    }
  }

  private applySession(user: UserProfile): void {
    this.isLoggedIn = true;
    this.currentPage = 'COMMUNITY';
    this.showAuthModal = false;
    this.sfService.setCurrentUser(user);
    this.currentUser = user;
    this.loadMatchmaking(user.id);
    this.persistSession();
    this.showToast(`¡Bienvenido a Streamfollows, @${user.username}! Tu cuenta está activa.`);
  }

  setPage(page: 'HOME' | 'COMMUNITY'): void {
    this.currentPage = page;
    localStorage.setItem('sf_current_page', page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (page === 'COMMUNITY' && !this.isLoggedIn) {
      this.showReaderModeToast();
    }
  }

  exploreApp(): void {
    this.setPage('COMMUNITY');
  }

  setTab(tab: 'FEED' | 'COLLABORATIONS' | 'EVENTS' | 'PLATFORMS' | 'PROFILE' | 'ADMIN'): void {
    this.activeTab = tab;
    this.currentPage = 'COMMUNITY';
    localStorage.setItem('sf_active_tab', tab);
    localStorage.setItem('sf_current_page', 'COMMUNITY');
    if (tab === 'ADMIN') {
      this.loadAdminUsers();
    }
    if (!this.isLoggedIn) {
      this.showReaderModeToast();
    }
  }

  isAdminTab(): boolean {
    return this.activeTab === 'ADMIN';
  }

  private showReaderModeToast(): void {
    if (sessionStorage.getItem('sf_reader_toast_shown')) {
      return;
    }
    sessionStorage.setItem('sf_reader_toast_shown', '1');
    this.showToast('Estás explorando la comunidad en modo lectura. Regístrate gratis para publicar e interactuar.');
  }

  openEditProfile(): void {
    this.profileEdit = {
      displayName: this.currentUser.displayName,
      bio: this.currentUser.bio
    };
    this.showEditProfile = true;
  }

  closeEditProfile(): void {
    this.showEditProfile = false;
  }

  saveProfile(): void {
    if (this.profileEdit.displayName.trim()) {
      this.currentUser.displayName = this.profileEdit.displayName.trim();
    }
    this.currentUser.bio = this.profileEdit.bio.trim();
    this.showEditProfile = false;
    this.persistSession();
    this.showToast('Perfil actualizado correctamente.');

    this.sfService.updateProfile(this.currentUser.id, {
      displayName: this.currentUser.displayName,
      bio: this.currentUser.bio
}).subscribe({
      next: (updated: UserProfile) => {
        this.currentUser = updated;
        this.sfService.setCurrentUser(updated);
        this.persistSession();
      }
    });
  }

  onAvatarSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.processImage(file, 512, true).then((dataUrl) => {
      this.currentUser.avatarUrl = dataUrl;
      this.sfService.setCurrentUser(this.currentUser);
      this.persistSession();
      this.showToast('Foto de perfil actualizada.');

      this.sfService.updateProfile(this.currentUser.id, { avatarUrl: dataUrl }).subscribe({
        next: (updated: UserProfile) => {
          this.currentUser = updated;
          this.sfService.setCurrentUser(updated);
          this.persistSession();
        }
      });
    });
  }

  onBannerSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.processImage(file, 1200, false).then((dataUrl) => {
      this.currentUser.bannerUrl = dataUrl;
      this.sfService.setCurrentUser(this.currentUser);
      this.persistSession();
      this.showToast('Portada actualizada.');

      this.sfService.updateProfile(this.currentUser.id, { bannerUrl: dataUrl }).subscribe({
        next: (updated: UserProfile) => {
          this.currentUser = updated;
          this.sfService.setCurrentUser(updated);
          this.persistSession();
        }
      });
    });
  }

  /* Recorta a cuadrado centrado (avatar, PNG con transparencia) o redimensiona (portada, JPG) sin deformar */
  private processImage(file: File, maxSize: number, square: boolean): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas no disponible.'));
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          if (square) {
            const side = Math.min(img.width, img.height);
            const sx = (img.width - side) / 2;
            const sy = (img.height - side) / 2;
            canvas.width = maxSize;
            canvas.height = maxSize;
            ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
            resolve(canvas.toDataURL('image/png'));
            return;
          }

          const scale = maxSize / img.width;
          const w = maxSize;
          const h = Math.min(Math.round(img.height * scale), 800);
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => reject(new Error('Imagen no válida.'));
        img.src = reader.result as string;
      };
      reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
      reader.readAsDataURL(file);
    });
  }

  countMyPosts(): number {
    return this.allPosts.filter((p) => p.authorId === this.currentUser.id).length;
  }

  countMyCollabs(): number {
    return this.allCollaborations.filter((c) => c.authorId === this.currentUser.id).length;
  }

  startAddSocial(): void {
    this.addingSocial = true;
    this.newSocialUrl = '';
  }

  cancelAddSocial(): void {
    this.addingSocial = false;
    this.newSocialUrl = '';
  }

  addSocialByUrl(): void {
    const raw = this.newSocialUrl.trim();
    if (!raw) {
      this.showToast('Escribe el link de tu red o sitio web para conectarlo.');
      return;
    }
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const site = this.getSiteInfo(url);
    if (!site) {
      this.showToast('Ingresa un enlace web válido.');
      return;
    }
    
    if (!this.currentUser.socialLinks) {
      this.currentUser.socialLinks = [];
    }

    if (this.currentUser.socialLinks.some((l) => l?.url && l.url.toLowerCase() === url.toLowerCase())) {
      this.showToast(`Ya tienes conectado este enlace (${url}).`);
      return;
    }

    const handle = this.extractHandleFromUrl(url, site.platform);
    const newLink: SocialLink = {
      platform: site.platform,
      handle,
      url,
      verified: false
    };

    const existingIndex = this.currentUser.socialLinks.findIndex(
      (l) => l?.platform && l.platform !== PlatformEnum.GENERAL && l.platform === site.platform
    );

    if (existingIndex >= 0) {
      this.currentUser.socialLinks[existingIndex] = newLink;
    } else {
      this.currentUser.socialLinks.push(newLink);
    }

    this.addingSocial = false;
    this.newSocialUrl = '';
    this.persistSession();
    this.sfService.setCurrentUser(this.currentUser);
    this.sfService.notifyUserRegistered(this.currentUser);
    this.sfService.notifyDataChanged();
    this.showToast(`Perfil/Web de ${site.name} conectado (@${handle}).`);

    this.sfService.addSocialLink(this.currentUser.id, newLink).subscribe({
      next: (updated: UserProfile) => {
        if (updated) {
          this.currentUser = updated;
          this.sfService.setCurrentUser(updated);
          this.sfService.notifyUserRegistered(updated);
          this.sfService.notifyDataChanged();
          this.persistSession();
        }
      },
      error: () => {
        this.sfService.updateProfile(this.currentUser.id, { socialLinks: this.currentUser.socialLinks }).subscribe({
          next: (upd: UserProfile) => {
            if (upd) {
              this.currentUser = upd;
              this.sfService.setCurrentUser(upd);
              this.sfService.notifyUserRegistered(upd);
              this.sfService.notifyDataChanged();
              this.persistSession();
            }
          }
        });
      }
    });
  }

  removeSocialLink(link: SocialLink): void {
    this.currentUser.socialLinks = this.currentUser.socialLinks.filter((l) => l !== link);
    this.persistSession();
    this.sfService.setCurrentUser(this.currentUser);
    this.sfService.notifyUserRegistered(this.currentUser);
    this.sfService.notifyDataChanged();
    this.showToast('Red desconectada.');

    this.sfService.updateProfile(this.currentUser.id, { socialLinks: this.currentUser.socialLinks }).subscribe({
      next: (updated: UserProfile) => {
        this.currentUser = updated;
        this.sfService.setCurrentUser(updated);
        this.sfService.notifyUserRegistered(updated);
        this.sfService.notifyDataChanged();
        this.persistSession();
      }
    });
  }

  openNichePicker(): void {
    this.pickerSelected = [...this.currentUser.categories];
    this.showNichePicker = true;
  }

  closeNichePicker(): void {
    this.showNichePicker = false;
    this.pickerSelected = [];
  }

  toggleNiche(key: string): void {
    const idx = this.pickerSelected.indexOf(key);
    if (idx >= 0) {
      this.pickerSelected.splice(idx, 1);
    } else {
      this.pickerSelected.push(key);
    }
  }

  isNicheSelected(key: string): boolean {
    return this.pickerSelected.includes(key);
  }

  saveNiches(): void {
    this.currentUser.categories = [...this.pickerSelected];
    this.showNichePicker = false;
    this.pickerSelected = [];
    this.persistSession();
    this.showToast('Nichos actualizados.');

    this.sfService.updateProfile(this.currentUser.id, { categories: this.currentUser.categories }).subscribe({
      next: (updated: UserProfile) => {
        this.currentUser = updated;
        this.sfService.setCurrentUser(updated);
        this.persistSession();
      }
    });
  }

  removeNiche(category: string): void {
    this.currentUser.categories = this.currentUser.categories.filter((c) => c !== category);
    this.persistSession();

    this.sfService.updateProfile(this.currentUser.id, { categories: this.currentUser.categories }).subscribe({
      next: (updated: UserProfile) => {
        this.currentUser = updated;
        this.sfService.setCurrentUser(updated);
        this.persistSession();
      }
    });
  }

  private extractHandleFromUrl(url: string, platform: PlatformEnum): string {
    try {
      const u = new URL(url);
      const parts = u.pathname.split('/').filter(Boolean);
      switch (platform) {
        case PlatformEnum.YOUTUBE:
          if (parts[0] === 'channel' || parts[0] === 'c' || parts[0] === 'user') return parts[1] || 'usuario';
          return parts[0]?.replace(/^@/, '') || 'usuario';
        case PlatformEnum.DISCORD:
          return parts[0] || 'invite';
        case PlatformEnum.X:
        case PlatformEnum.TWITCH:
        case PlatformEnum.KICK:
        case PlatformEnum.TIKTOK:
        case PlatformEnum.INSTAGRAM:
        case PlatformEnum.FACEBOOK:
        default:
          return parts[0]?.replace(/^@/, '') || u.hostname.split('.')[0];
      }
    } catch {
      return 'usuario';
    }
  }

  platformLabel(platform: PlatformEnum): string {
    const map: Partial<Record<PlatformEnum, string>> = {
      [PlatformEnum.TWITCH]: 'Twitch',
      [PlatformEnum.KICK]: 'Kick',
      [PlatformEnum.YOUTUBE]: 'YouTube',
      [PlatformEnum.TIKTOK]: 'TikTok',
      [PlatformEnum.INSTAGRAM]: 'Instagram',
      [PlatformEnum.FACEBOOK]: 'Facebook',
      [PlatformEnum.X]: 'X',
      [PlatformEnum.DISCORD]: 'Discord',
    };
    return map[platform] || platform;
  }

  hasMetrics(): boolean {
    const m = this.currentUser.metrics;
    return !!m && (m.followersCount > 0 || m.avgViews > 0 || m.avgLiveViewers > 0 || m.videosCount > 0);
  }

  filterByPlatform(platform: PlatformEnum): void {
    this.selectedPlatform = platform;
    this.loadPosts();
  }

  toggleLike(post: Post): void {
    if (!this.isLoggedIn) {
      this.openAuth('REGISTER');
      this.showToast('Regístrate gratis para dar Me Gusta y apoyar creadores.');
      return;
    }

    const isLiked = post.likedBy.includes(this.currentUser.id);
    if (isLiked) {
      post.likedBy = post.likedBy.filter((id) => id !== this.currentUser.id);
      post.likesCount = Math.max(0, post.likesCount - 1);
    } else {
      post.likedBy.push(this.currentUser.id);
      post.likesCount += 1;
    }
    this.sfService.toggleLike(post.id, this.currentUser.id).subscribe();
  }

  toggleComments(postId: string): void {
    if (this.activeComments[postId]) {
      delete this.activeComments[postId];
    } else {
      this.sfService.getComments(postId).subscribe((comments: Comment[]) => {
        this.activeComments[postId] = comments;
      });
    }
  }

  submitComment(postId: string): void {
    if (!this.isLoggedIn) {
      this.openAuth('REGISTER');
      this.showToast('Regístrate para dejar comentarios en el feed.');
      return;
    }

    const text = this.newCommentText[postId] || '';
    const media = this.commentMedia[postId];
    if (!text.trim() && !media) return;

    this.sfService.addComment(
      postId,
      this.currentUser.id,
      text,
      media?.type !== 'EMOJI' ? media?.url : undefined,
      media?.type === 'STICKER' || media?.type === 'GIF' ? media.type : undefined,
      media?.type === 'EMOJI' ? media?.emoji : undefined
    )
      .subscribe({
        next: (newComment: Comment) => {
          if (!this.activeComments[postId]) {
            this.activeComments[postId] = [];
          }
          this.activeComments[postId].push(newComment);
          const post = this.posts.find((p) => p.id === postId);
          if (post) post.commentsCount += 1;
          this.newCommentText[postId] = '';
          delete this.commentMedia[postId];
          delete this.showCommentPicker[postId];
        },
error: (err: { status: number; error?: { message?: string } }) => {
          if (err?.status === 404) {
            this.showToast('Ese comentario requiere un perfil válido. Regístrate de nuevo.');
          } else {
            this.showToast('No pudimos enviar tu comentario. Inténtalo de nuevo.');
          }
        }
      });
  }

  toggleCommentPicker(postId: string): void {
    this.showCommentPicker[postId] = !this.showCommentPicker[postId];
  }

  onCommentMediaPick(postId: string, media: PostMedia): void {
    if (media.type === 'EMOJI') {
      this.newCommentText[postId] = (this.newCommentText[postId] || '') + (media.emoji || '');
    } else {
      this.commentMedia[postId] = media;
    }
    this.showCommentPicker[postId] = false;
  }

  clearCommentMedia(postId: string): void {
    delete this.commentMedia[postId];
  }

  claimSupport(post: Post): void {
    if (!this.isLoggedIn) {
      this.openAuth('REGISTER');
      this.showToast('Crea tu cuenta gratis para apoyar creadores.');
      return;
    }

    if (post.authorId === this.currentUser.id) {
      this.showToast('No puedes apoyar tu propia campaña.');
      return;
    }

    if (post.targetLink) {
      window.open(post.targetLink, '_blank');
    }

    this.sfService.claimSupport(post.id, this.currentUser.id).subscribe({
      next: () => {
        post.claimsCount += 1;
        this.showToast('Acción completada. ¡Gracias por apoyar al creador!');
      },
      error: (err: { status: number; error?: { message?: string } }) => {
        if (err?.status === 400) {
          this.showToast(err.error?.message || 'Ya has reclamado este objetivo.');
        } else if (err?.status === 404) {
          this.showToast('Tu perfil no existe en el servidor. Regístrate de nuevo.');
        } else {
          this.showToast('No pudimos registrar tu apoyo. Inténtalo de nuevo.');
        }
      }
    });
  }

  onCreateRequested(): void {
    if (!this.isLoggedIn) {
      this.openAuth('REGISTER');
      this.showToast('Regístrate gratis para publicar en el feed.');
      return;
    }
    if (this.activeTab !== 'FEED') {
      this.setTab('FEED');
    }
    this.feedShowPicker = false;
    this.feedShowLink = false;
    this.feedComposerExpanded = true;
  }

  private collapseFeedComposer(): void {
    this.feedComposerExpanded = false;
    this.feedShowLink = false;
    this.feedShowPicker = false;
  }

  feedToggleLink(): void {
    this.feedShowLink = !this.feedShowLink;
    this.feedMenuOpen = false;
    if (!this.feedShowLink) this.postDraft.targetLink = '';
  }

  /* Menú "+": desplegable con las opciones de publicación */
  toggleFeedMenu(): void {
    this.feedMenuOpen = !this.feedMenuOpen;
    if (this.feedMenuOpen) this.feedShowPicker = false;
  }

  toggleBanner(): void {
    this.bannerExpanded = !this.bannerExpanded;
  }

  feedQuickStickers(): void {
    this.feedShowPicker = !this.feedShowPicker;
    this.feedMenuOpen = false;
  }

  /* Adjuntar un archivo (foto, video o documento) desde el menú */
  feedOnAttachmentSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.feedMenuOpen = false;

    if (file.type.startsWith('image/')) {
      this.feedOnImageSelected(event);
      return;
    }
    if (file.type.startsWith('video/')) {
      const reader = new FileReader();
      reader.onload = () => {
        this.postDraft.videoUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.postDraft.documentName = file.name;
      this.postDraft.documentUrl = reader.result as string;
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  feedRemoveVideo(): void {
    this.postDraft.videoUrl = '';
  }

  feedRemoveDocument(): void {
    this.postDraft.documentName = '';
    this.postDraft.documentUrl = '';
  }

  /* Encuestas: editor inline en el composer */
  toggleFeedPoll(): void {
    this.feedPollOpen = !this.feedPollOpen;
    this.feedMenuOpen = false;
    if (this.feedPollOpen && !this.postDraft.poll) {
      this.postDraft.poll = {
        question: '',
        options: [
          { label: '', votes: 0, voters: [] },
          { label: '', votes: 0, voters: [] },
        ],
      };
    }
  }

  feedAddPollOption(): void {
    const poll = this.postDraft.poll;
    if (!poll) return;
    if (poll.options.length >= 5) return;
    poll.options.push({ label: '', votes: 0, voters: [] });
  }

  feedRemovePollOption(index: number): void {
    const poll = this.postDraft.poll;
    if (!poll || poll.options.length <= 2) return;
    poll.options.splice(index, 1);
  }

  feedGoCreateEvent(): void {
    this.feedMenuOpen = false;
    this.setTab('EVENTS');
    this.showToast('Cuéntale a la comunidad sobre tu próximo evento.');
  }

  feedAddMedia(media: PostMedia): void {
    if (media.type === 'EMOJI') {
      this.postDraft.content += media.emoji || '';
      this.feedShowPicker = false;
      return;
    }
    this.postDraft.media.push({ ...media });
    this.feedShowPicker = false;
  }

  feedRemoveMedia(index: number): void {
    this.postDraft.media.splice(index, 1);
  }

  feedRemoveImage(): void {
    this.postDraft.imageUrl = '';
  }

  feedOnImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 900;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          const scale = Math.min(maxSize / width, maxSize / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, width, height);
        this.postDraft.imageUrl = canvas.toDataURL('image/jpeg', 0.82);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  private resetPostDraft(): void {
    this.postDraft = { content: '', imageUrl: '', videoUrl: '', documentName: '', documentUrl: '', targetLink: '', poll: null, media: [] };
    this.feedPollOpen = false;
  }

  private extractUrlFromText(text: string): string | null {
    const match = text.match(/https?:\/\/[^\s]+/i);
    return match ? match[0].replace(/[.,;:!?"')\]]+$/, '') : null;
  }

  submitNewPost(): void {
    const content = this.postDraft.content.trim();
    const hasAttachment =
      this.postDraft.media.length > 0 ||
      !!this.postDraft.imageUrl ||
      !!this.postDraft.videoUrl ||
      !!this.postDraft.documentUrl ||
      !!this.postDraft.targetLink ||
      !!this.postDraft.poll;

    if (!content && !hasAttachment) {
      this.showToast('Escribe algo o adjunta un sticker para publicar.');
      this.collapseFeedComposer();
      return;
    }

    const autoLink = this.postDraft.targetLink || this.extractUrlFromText(content) || undefined;

    const payload: Partial<Post> = {
      authorId: this.currentUser.id,
      title: '',
      content,
      imageUrl: this.postDraft.imageUrl || undefined,
      videoUrl: this.postDraft.videoUrl || undefined,
      documentName: this.postDraft.documentName || undefined,
      documentUrl: this.postDraft.documentUrl || undefined,
      targetLink: autoLink,
      poll: this.postDraft.poll || undefined,
      media: this.postDraft.media.length ? this.postDraft.media : undefined,
      platform: PlatformEnum.GENERAL,
      postType: PostTypeEnum.SOCIAL,
    };

    this.sfService.createPost(payload).subscribe({
      next: (created: Post) => {
        this.posts.unshift(created);
        this.collapseFeedComposer();
        this.showToast('Tu publicación fue compartida con la comunidad.');
        this.resetPostDraft();
      },
      error: (err: { status: number; error?: { message?: string } }) => {
        if (err?.status === 404) {
          this.isLoggedIn = false;
          localStorage.removeItem('sf_session_user');
          this.openAuth('REGISTER');
          this.showToast('Tu perfil dejó de existir en el servidor. Regístrate de nuevo para publicar.');
        } else {
          this.showToast('No pudimos publicar tu estado. Asegúrate de estar registrado e inténtalo de nuevo.');
        }
      }
    });
  }

  votePoll(post: Post, optionIndex: number): void {
    if (!this.isLoggedIn) {
      this.openAuth('REGISTER');
      this.showToast('Regístrate gratis para votar en encuestas.');
      return;
    }
    if (!post.poll || optionIndex < 0 || optionIndex >= post.poll.options.length) {
      return;
    }
    if (this.hasVotedPoll(post, optionIndex)) {
      return;
    }

    this.sfService.votePoll(post.id, this.currentUser.id, optionIndex).subscribe({
      next: (updated: Post) => {
        if (updated.poll) {
          post.poll = updated.poll;
        }
        this.showToast('Voto registrado.');
      },
      error: () => {
        this.showToast('No pudimos registrar tu voto. Inténtalo de nuevo.');
      }
    });
  }

  hasVotedPoll(post: Post, optionIndex: number): boolean {
    if (!post.poll || !post.poll.options[optionIndex]) return true;
    return post.poll.options[optionIndex].voters.includes(this.currentUser.id);
  }

  pollPercent(post: Post, optionIndex: number): number {
    if (!post.poll) return 0;
    const total = post.poll.options.reduce((sum, o) => sum + o.votes, 0);
    const votes = post.poll.options[optionIndex].votes;
    return total === 0 ? 0 : Math.round((votes / total) * 100);
  }

  filterByAuthor(posts: Post[], authorId: string): Post[] {
    return posts.filter((p) => p.authorId === authorId);
  }

  filterCollabsByAuthor(collabs: Collaboration[], authorId: string): Collaboration[] {
    return collabs.filter((c) => c.authorId === authorId);
  }

  getPlatformColor(platform: PlatformEnum): string {
    const colors: Record<PlatformEnum, string> = {
      [PlatformEnum.TWITCH]: '#9146ff',
      [PlatformEnum.KICK]: '#53fc18',
      [PlatformEnum.YOUTUBE]: '#ff0000',
      [PlatformEnum.TIKTOK]: '#fe2c55',
      [PlatformEnum.INSTAGRAM]: '#e1306c',
      [PlatformEnum.FACEBOOK]: '#1877f2',
      [PlatformEnum.X]: '#e7e9ea',
      [PlatformEnum.DISCORD]: '#5865f2',
      [PlatformEnum.GENERAL]: '#a855f7',
      [PlatformEnum.ALL]: '#6366f1',
    };
    return colors[platform] || '#a855f7';
  }

  getRoleColor(role: RoleNeededEnum): string {
    const colors: Record<RoleNeededEnum, string> = {
      [RoleNeededEnum.EDITOR]: '#f59e0b',
      [RoleNeededEnum.DISENADOR]: '#ec4899',
      [RoleNeededEnum.STREAMER_PARTNER]: '#10b981',
      [RoleNeededEnum.PROGRAMADOR]: '#3b82f6',
      [RoleNeededEnum.NARRADOR]: '#8b5cf6',
      [RoleNeededEnum.MODERADOR]: '#ef4444',
    };
    return colors[role] || '#6366f1';
  }

  getRoleIcon(role: RoleNeededEnum): string {
    const icons: Record<RoleNeededEnum, string> = {
      [RoleNeededEnum.EDITOR]: 'fa-solid fa-video',
      [RoleNeededEnum.DISENADOR]: 'fa-solid fa-palette',
      [RoleNeededEnum.STREAMER_PARTNER]: 'fa-solid fa-user-tie',
      [RoleNeededEnum.PROGRAMADOR]: 'fa-solid fa-code',
      [RoleNeededEnum.NARRADOR]: 'fa-solid fa-microphone',
      [RoleNeededEnum.MODERADOR]: 'fa-solid fa-shield',
    };
    return icons[role] || 'fa-solid fa-user';
  }

  getRoleLabel(role: RoleNeededEnum): string {
    const labels: Record<RoleNeededEnum, string> = {
      [RoleNeededEnum.EDITOR]: 'Editor',
      [RoleNeededEnum.DISENADOR]: 'Diseñador',
      [RoleNeededEnum.STREAMER_PARTNER]: 'Streamer Partner',
      [RoleNeededEnum.PROGRAMADOR]: 'Programador',
      [RoleNeededEnum.NARRADOR]: 'Narrador',
      [RoleNeededEnum.MODERADOR]: 'Moderador',
    };
    return labels[role] || role;
  }

  getVideoEmbed(url?: string): string | null {
    if (!url || url.startsWith('data:')) return null;

    let match: RegExpMatchArray | null;
    match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
    if (match) return `https://www.youtube.com/embed/${match[1]}`;

    match = url.match(/twitch\.tv\/(\w+)/);
    if (match) return `https://player.twitch.tv/?channel=${match[1]}&parent=localhost&muted=true`;

    match = url.match(/kick\.com\/([\w-]+)/);
    if (match) return `https://player.kick.com/${match[1]}`;

    return null;
  }

  safeVideoUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  openCreateCollab(): void {
    if (!this.isLoggedIn) {
      this.openAuth('REGISTER');
      this.showToast('Regístrate gratis para publicar colaboraciones.');
      return;
    }
    this.showCollabModal = true;
  }

  closeCollabModal(): void {
    this.showCollabModal = false;
  }

  submitNewCollab(): void {
    if (!this.newCollab.title || !this.newCollab.description) {
      this.showToast('Completa el título y la descripción de la colaboración.');
      return;
    }

    this.sfService.createCollaboration({
      authorId: this.currentUser.id,
      title: this.newCollab.title,
      description: this.newCollab.description,
      roleNeeded: this.newCollab.roleNeeded,
      category: this.newCollab.category || 'General'
    }).subscribe({
      next: (created: Collaboration) => {
        this.collaborations.unshift(created);
        this.closeCollabModal();
        this.showToast('Tu colaboración fue publicada en el Marketplace.');
        this.newCollab = {
          title: '',
          description: '',
          roleNeeded: RoleNeededEnum.EDITOR,
          category: ''
        };
      },
      error: () => {
        this.showToast('No pudimos publicar tu colaboración. Inténtalo de nuevo.');
      }
    });
  }

  applyToCollab(collab: Collaboration): void {
    if (!this.isLoggedIn) {
      this.openAuth('REGISTER');
      this.showToast('Regístrate gratis para postularte a colaboraciones.');
      return;
    }

    if (collab.authorId === this.currentUser.id) {
      this.showToast('No puedes postularte a tu propia colaboración.');
      return;
    }

    this.sfService.applyToCollaboration(collab.id, this.currentUser.id).subscribe({
      next: (updated: any) => {
        collab.applicants = updated.applicants || [...(collab.applicants || []), this.currentUser.id];
        collab.applicantsCount = updated.applicantsCount;
        this.showToast('Postulación enviada. El creador revisará tu perfil y te contactará.');
      },
      error: () => {
        this.showToast('No pudimos enviar tu postulación. Inténtalo de nuevo.');
      }
    });
  }

  hasApplied(collab: Collaboration): boolean {
    return (collab.applicants || []).includes(this.currentUser.id);
  }

  showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastHiding = false;
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    if (this.toastHideTimer) {
      clearTimeout(this.toastHideTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.dismissToast();
    }, 3500);
  }

  dismissToast(): void {
    if (!this.toastMessage) {
      return;
    }
    this.toastHiding = true;
    if (this.toastHideTimer) {
      clearTimeout(this.toastHideTimer);
    }
    this.toastHideTimer = setTimeout(() => {
      this.toastMessage = null;
      this.toastHiding = false;
    }, 250);
  }

  getPlatformClass(platform: PlatformEnum): string {
    switch (platform) {
      case PlatformEnum.TWITCH: return 'badge-twitch';
      case PlatformEnum.KICK: return 'badge-kick';
      case PlatformEnum.YOUTUBE: return 'badge-youtube';
      case PlatformEnum.TIKTOK: return 'badge-tiktok';
      case PlatformEnum.INSTAGRAM: return 'badge-instagram';
      case PlatformEnum.FACEBOOK: return 'badge-facebook';
      default: return 'badge-general';
    }
  }

  getPlatformIcon(platform: PlatformEnum): string {
    switch (platform) {
      case PlatformEnum.TWITCH: return 'fa-brands fa-twitch';
      case PlatformEnum.KICK: return 'icon-kick';
      case PlatformEnum.YOUTUBE: return 'fa-brands fa-youtube';
      case PlatformEnum.TIKTOK: return 'fa-brands fa-tiktok';
      case PlatformEnum.INSTAGRAM: return 'fa-brands fa-instagram';
      case PlatformEnum.FACEBOOK: return 'fa-brands fa-facebook';
      default: return 'fa-solid fa-globe';
    }
  }

  getSiteInfo(url: string): { name: string; icon: string; platform: PlatformEnum; accent: string } {
    const defaultInfo = { name: 'Sitio Web', icon: 'fa-solid fa-globe', platform: PlatformEnum.GENERAL, accent: '#06b6d4' };
    try {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, '').toLowerCase();
      const sites = [
        { match: /kick\.com/, name: 'Kick', icon: 'icon-kick', platform: PlatformEnum.KICK, accent: '#53fc18' },
        { match: /twitch\.tv/, name: 'Twitch', icon: 'fa-brands fa-twitch', platform: PlatformEnum.TWITCH, accent: '#9146ff' },
        { match: /youtube\.com|youtu\.be/, name: 'YouTube', icon: 'fa-brands fa-youtube', platform: PlatformEnum.YOUTUBE, accent: '#ff0000' },
        { match: /tiktok\.com/, name: 'TikTok', icon: 'fa-brands fa-tiktok', platform: PlatformEnum.TIKTOK, accent: '#fe2c55' },
        { match: /instagram\.com/, name: 'Instagram', icon: 'fa-brands fa-instagram', platform: PlatformEnum.INSTAGRAM, accent: '#e1306c' },
        { match: /facebook\.com|fb\.com/, name: 'Facebook', icon: 'fa-brands fa-facebook', platform: PlatformEnum.FACEBOOK, accent: '#1877f2' },
        { match: /x\.com|twitter\.com/, name: 'X', icon: 'fa-brands fa-x-twitter', platform: PlatformEnum.X, accent: '#e7e9ea' },
        { match: /discord\.gg|discord\.com/, name: 'Discord', icon: 'fa-brands fa-discord', platform: PlatformEnum.DISCORD, accent: '#5865f2' },
      ];
      const site = sites.find((s) => s.match.test(host));
      if (site) return site;
      return { ...defaultInfo, name: host || 'Sitio Web' };
    } catch {
      return defaultInfo;
    }
  }

  getCampaignInfo(key: CampaignTypeEnum): { label: string; icon: string; accent: string } {
    const map: Record<CampaignTypeEnum, { label: string; icon: string; accent: string }> = {
      [CampaignTypeEnum.BUSCO_SEGUIDORES]: { label: 'Busco Seguidores', icon: 'fa-user-plus', accent: '#3b82f6' },
      [CampaignTypeEnum.BUSCO_ESPECTADORES]: { label: 'Busco Espectadores', icon: 'fa-eye', accent: '#8b5cf6' },
      [CampaignTypeEnum.BUSCO_COLABORADORES]: { label: 'Busco Colaboradores', icon: 'fa-handshake', accent: '#10b981' },
      [CampaignTypeEnum.BUSCO_COMUNIDAD]: { label: 'Busco Comunidad', icon: 'fa-users', accent: '#f59e0b' },
      [CampaignTypeEnum.BUSCO_OPINIONES]: { label: 'Busco Feedback', icon: 'fa-comments', accent: '#ec4899' },
    };
    return map[key] || { label: key, icon: 'fa-bullseye', accent: '#a855f7' };
  }

  getActionsLabel(action: ActionTypeEnum): string {
    const map: Record<ActionTypeEnum, string> = {
      [ActionTypeEnum.VER_VIDEO]: 'Ver video',
      [ActionTypeEnum.ENTRAR_DIRECTO]: 'Entrar al directo',
      [ActionTypeEnum.DAR_FEEDBACK]: 'Dar feedback',
      [ActionTypeEnum.COMPARTIR]: 'Compartir',
      [ActionTypeEnum.SEGUIR]: 'Seguir',
      [ActionTypeEnum.COMENTAR]: 'Comentar',
      [ActionTypeEnum.PROBAR_JUEGO_APP]: 'Probar juego/app',
    };
    return map[action] || action;
  }

  getRoleInfo(role: RoleNeededEnum): { label: string; icon: string; accent: string } {
    const map: Record<RoleNeededEnum, { label: string; icon: string; accent: string }> = {
      [RoleNeededEnum.EDITOR]: { label: 'Editor', icon: 'fa-scissors', accent: '#06b6d4' },
      [RoleNeededEnum.DISENADOR]: { label: 'Diseñador', icon: 'fa-palette', accent: '#ec4899' },
      [RoleNeededEnum.STREAMER_PARTNER]: { label: 'Streamer Partner', icon: 'fa-tower-broadcast', accent: '#8b5cf6' },
      [RoleNeededEnum.PROGRAMADOR]: { label: 'Programador', icon: 'fa-code', accent: '#10b981' },
      [RoleNeededEnum.NARRADOR]: { label: 'Narrador', icon: 'fa-microphone-lines', accent: '#f59e0b' },
      [RoleNeededEnum.MODERADOR]: { label: 'Moderador', icon: 'fa-shield-halved', accent: '#3b82f6' },
    };
    return map[role] || { label: role, icon: 'fa-user-gear', accent: '#a855f7' };
  }
}
