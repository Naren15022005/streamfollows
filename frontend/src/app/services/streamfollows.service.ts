import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, Subject, tap } from 'rxjs';
import { 
  Post, 
  UserProfile, 
  Comment, 
  SupportClaim, 
  Collaboration, 
  CreatorEvent, 
  Sticker,
  PlatformEnum, 
  PostTypeEnum, 
  CreatorLevelEnum,
  AdminMetrics,
  AuditLog
} from '../models/streamfollows.models';

@Injectable({
  providedIn: 'root'
})
export class StreamfollowsService {
  private apiUrl = 'http://localhost:3000/api';
  private broadcastChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('sf_live_sync') : null;

  private userRegisteredSubject = new Subject<UserProfile>();
  userRegistered$ = this.userRegisteredSubject.asObservable();

  private dataUpdatedSubject = new Subject<void>();
  dataUpdated$ = this.dataUpdatedSubject.asObservable();

  private currentUserSubject = new BehaviorSubject<UserProfile>({
    id: 'usr-1',
    username: 'AlexStreamer',
    displayName: 'Alex Streamer',
    email: 'alex@streamfollows.dev',
    avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Alex',
    bio: 'Streamer en Twitch & Creador de Contenido Tech',
    country: 'México',
    languages: ['Español', 'Inglés'],
    categories: ['Gaming', 'Tech'],
    tier: CreatorLevelEnum.NIVEL_3_CREADOR_ACTIVO,
    socialLinks: [],
    metrics: {
      followersCount: 1500,
      avgViews: 450,
      avgLiveViewers: 85,
      videosCount: 32,
      publishFrequency: 'Semanal',
      timeOnPlatformDays: 120
    },
    achievements: [],
    createdAt: new Date().toISOString()
  });

  currentUser$ = this.currentUserSubject.asObservable();

  private cachedPosts: Post[] = [];
  private cachedCollabs: Collaboration[] = [];
  private cachedEvents: CreatorEvent[] = [];
  private cachedUsers: UserProfile[] = [];

  constructor(private http: HttpClient) {
    this.initCachesFromStorage();
  }

  private initCachesFromStorage(): void {
    try {
      const p = localStorage.getItem('sf_cached_posts');
      if (p) this.cachedPosts = JSON.parse(p);

      const c = localStorage.getItem('sf_cached_collabs');
      if (c) this.cachedCollabs = JSON.parse(c);

      const e = localStorage.getItem('sf_cached_events');
      if (e) this.cachedEvents = JSON.parse(e);

      const u = localStorage.getItem('sf_cached_users_list');
      if (u) this.cachedUsers = JSON.parse(u);
    } catch (err) {}
  }

  getCurrentUser(): UserProfile {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return !!this.currentUserSubject.value?.id;
  }

  notifyUserRegistered(user: UserProfile) {
    this.userRegisteredSubject.next(user);
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({ type: 'USER_REGISTERED', user });
    }
  }

  notifyDataChanged() {
    this.dataUpdatedSubject.next();
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({ type: 'DATA_CHANGED' });
    }
  }

  setCurrentUser(user: UserProfile) {
    this.currentUserSubject.next(user);
    this.notifyUserRegistered(user);
  }

  register(data: { username: string; email: string; bio?: string }): Observable<{ user: UserProfile; token: string }> {
    return this.http.post<{ user: UserProfile; token: string }>(`${this.apiUrl}/auth/register`, data).pipe(
      tap((res: { user: UserProfile; token: string }) => {
        if (res.user) {
          this.notifyUserRegistered(res.user);
        }
      })
    );
  }

  login(identifier: string): Observable<{ user: UserProfile; token: string }> {
    return this.http.post<{ user: UserProfile; token: string }>(`${this.apiUrl}/auth/login`, { identifier }).pipe(
      tap((res: { user: UserProfile; token: string }) => {
        if (res.user) {
          this.notifyUserRegistered(res.user);
        }
      })
    );
  }

  getUserById(id: string): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/users/${id}`);
  }

  getPosts(platform?: PlatformEnum, postType?: PostTypeEnum, campaignType?: string): Observable<Post[]> {
    let url = `${this.apiUrl}/posts`;
    const params: string[] = [];
    if (platform && platform !== PlatformEnum.ALL) params.push(`platform=${platform}`);
    if (postType) params.push(`postType=${postType}`);
    if (campaignType) params.push(`campaignType=${campaignType}`);
    if (params.length > 0) url += `?${params.join('&')}`;

    return this.http.get<Post[]>(url).pipe(
      tap((posts: Post[]) => {
        if (posts && Array.isArray(posts) && posts.length > 0) {
          this.cachedPosts = posts;
          localStorage.setItem('sf_cached_posts', JSON.stringify(posts));
        }
      })
    );
  }

  getCachedPosts(): Post[] {
    if (!this.cachedPosts || this.cachedPosts.length === 0) {
      this.initCachesFromStorage();
    }
    return this.cachedPosts;
  }

  createPost(data: Partial<Post>): Observable<Post> {
    return this.http.post<Post>(`${this.apiUrl}/posts`, data).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  toggleLike(postId: string, userId: string): Observable<Post> {
    return this.http.patch<Post>(`${this.apiUrl}/posts/${postId}/like`, { userId }).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  votePoll(postId: string, voterId: string, optionIndex: number): Observable<Post> {
    return this.http.patch<Post>(`${this.apiUrl}/posts/${postId}/poll`, { voterId, optionIndex }).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  getComments(postId: string): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.apiUrl}/posts/${postId}/comments`);
  }

  addComment(postId: string, authorId: string, content: string, gifUrl?: string, mediaType?: 'GIF' | 'STICKER', emoji?: string): Observable<Comment> {
    return this.http.post<Comment>(`${this.apiUrl}/posts/${postId}/comments`, { authorId, content, gifUrl, mediaType, emoji }).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  claimSupport(postId: string, claimerId: string, proofUrl?: string): Observable<SupportClaim> {
    return this.http.post<SupportClaim>(`${this.apiUrl}/posts/${postId}/claim`, { claimerId, proofUrl }).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  getPendingClaims(authorId: string): Observable<SupportClaim[]> {
    return this.http.get<SupportClaim[]>(`${this.apiUrl}/posts/claims/pending/${authorId}`);
  }

  verifyClaim(claimId: string, approve: boolean): Observable<SupportClaim> {
    return this.http.patch<SupportClaim>(`${this.apiUrl}/posts/claims/${claimId}/verify`, { approve }).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  getCollaborations(role?: string, category?: string, status?: string): Observable<Collaboration[]> {
    let url = `${this.apiUrl}/collaborations`;
    const params: string[] = [];
    if (role && role !== 'ALL') params.push(`role=${role}`);
    if (category) params.push(`category=${category}`);
    if (status && status !== 'ALL') params.push(`status=${status}`);
    if (params.length > 0) url += `?${params.join('&')}`;

    return this.http.get<Collaboration[]>(url).pipe(
      tap((collabs: Collaboration[]) => {
        if (collabs && Array.isArray(collabs) && collabs.length > 0) {
          this.cachedCollabs = collabs;
          localStorage.setItem('sf_cached_collabs', JSON.stringify(collabs));
        }
      })
    );
  }

  getCachedCollabs(): Collaboration[] {
    if (!this.cachedCollabs || this.cachedCollabs.length === 0) {
      this.initCachesFromStorage();
    }
    return this.cachedCollabs;
  }

  createCollaboration(data: Partial<Collaboration>): Observable<Collaboration> {
    return this.http.post<Collaboration>(`${this.apiUrl}/collaborations`, data).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  applyCollaboration(collabId: string, userId: string): Observable<Collaboration> {
    return this.http.post<Collaboration>(`${this.apiUrl}/collaborations/${collabId}/apply`, { userId }).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  applyToCollaboration(collabId: string, userId: string): Observable<Collaboration> {
    return this.applyCollaboration(collabId, userId);
  }

  getEvents(): Observable<CreatorEvent[]> {
    return this.http.get<CreatorEvent[]>(`${this.apiUrl}/events`).pipe(
      tap((events: CreatorEvent[]) => {
        if (events && Array.isArray(events) && events.length > 0) {
          this.cachedEvents = events;
          localStorage.setItem('sf_cached_events', JSON.stringify(events));
        }
      })
    );
  }

  getCachedEvents(): CreatorEvent[] {
    if (!this.cachedEvents || this.cachedEvents.length === 0) {
      this.initCachesFromStorage();
    }
    return this.cachedEvents;
  }

  getLeaderboard(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.apiUrl}/users/leaderboard`).pipe(
      tap((users: UserProfile[]) => {
        if (users && Array.isArray(users) && users.length > 0) {
          this.cachedUsers = users;
          localStorage.setItem('sf_cached_users_list', JSON.stringify(users));
        }
      })
    );
  }

  getMatchmakingRecommendations(userId: string): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.apiUrl}/users/matchmaking/${userId}`);
  }

  updateProfile(id: string, updateData: Partial<UserProfile>): Observable<UserProfile> {
    return this.http.patch<UserProfile>(`${this.apiUrl}/users/${id}`, updateData).pipe(
      tap((updated: UserProfile) => {
        this.notifyUserRegistered(updated);
        this.notifyDataChanged();
      })
    );
  }

  addSocialLink(id: string, link: { platform: PlatformEnum; handle: string; url: string; verified: boolean }): Observable<UserProfile> {
    return this.http.post<UserProfile>(`${this.apiUrl}/users/${id}/social-link`, link).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  getAllUsers(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.apiUrl}/users`).pipe(
      tap((users: UserProfile[]) => {
        if (users && Array.isArray(users) && users.length > 0) {
          this.cachedUsers = users;
          localStorage.setItem('sf_cached_users_list', JSON.stringify(users));
        }
      })
    );
  }

  getCachedUsers(): UserProfile[] {
    if (!this.cachedUsers || this.cachedUsers.length === 0) {
      this.initCachesFromStorage();
    }
    return this.cachedUsers;
  }

  deleteUser(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.apiUrl}/users/${id}`).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  adminLogin(password: string): Observable<{ success: boolean; token: string }> {
    return this.http.post<{ success: boolean; token: string }>(`${this.apiUrl}/admin/login`, { password });
  }

  getAdminMetrics(): Observable<AdminMetrics> {
    return this.http.get<AdminMetrics>(`${this.apiUrl}/admin/metrics`);
  }

  getAdminAuditLogs(): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.apiUrl}/admin/audit-logs`);
  }

  adminDeletePost(postId: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.apiUrl}/admin/posts/${postId}`).pipe(
      tap(() => this.notifyDataChanged())
    );
  }

  deletePostAdmin(postId: string): Observable<{ success: boolean }> {
    return this.adminDeletePost(postId);
  }

  getCommunityStickers(): Observable<Sticker[]> {
    return this.http.get<Sticker[]>(`${this.apiUrl}/stickers`);
  }

  getMyStickers(): Observable<Sticker[]> {
    return this.http.get<Sticker[]>(`${this.apiUrl}/stickers/mine`);
  }

  createSticker(sticker: Partial<Sticker>): Observable<Sticker> {
    return this.http.post<Sticker>(`${this.apiUrl}/stickers`, sticker);
  }

  deleteSticker(id: string): Observable<{ success: boolean }> {
    return this.http.delete<{ success: boolean }>(`${this.apiUrl}/stickers/${id}`);
  }
}