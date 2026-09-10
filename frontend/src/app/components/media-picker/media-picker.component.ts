import { Component, Output, EventEmitter, Input, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { PostMedia, Sticker, StickerPack } from '../../models/streamfollows.models';
import { StreamfollowsService } from '../../services/streamfollows.service';

export interface GiphyItem {
  url: string;
  kind: 'gifs' | 'stickers';
}

const STICKER_SIZE = 512;

@Component({
  selector: 'app-media-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './media-picker.component.html',
  styleUrls: ['./media-picker.component.css']
})
export class MediaPickerComponent implements OnInit {
  @Input() currentUserId = '';
  @Output() pick = new EventEmitter<PostMedia>();

  private readonly STICKERS_KEY = 'sf_custom_stickers';
  private readonly PACKS_KEY = 'sf_sticker_packs';
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  emojis: string[] = [
    '🔥', '🎮', '😎', '😂', '❤️', '👀', '🚀', '💜',
    '🎉', '😮', '🤝', '⚡', '🎬', '😅', '👍', '🥳',
    '😱', '🎧', '📸', '🎯', '🙌', '🕹️', '🌟', '🫡'
  ];

  tab: 'MINE' | 'EMOJIS' | 'GIFS' = 'MINE';
  gifTab: 'gifs' | 'stickers' = 'gifs';
  query = '';
  results: GiphyItem[] = [];
  loading = false;
  error = '';

  savedMarkers: Record<string, boolean> = {};
  customStickers: GiphyItem[] = [];
  communityStickers: Sticker[] = [];
  myStickers: Sticker[] = [];
  communityLoading = false;

  /* Gestor de sticker (double click / mantener presionado): vista completa + acciones */
  managerOpen = false;
  managerMode: 'actions' | 'pack' = 'actions';
  managerSticker: GiphyItem | null = null;
  managerPackId: string | null = null;
  creatingPack = false;
  addingToPack = false;
  newPackName = '';
  packs: StickerPack[] = [];

  flashUrl: string | null = null;

  private pressTimer: ReturnType<typeof setTimeout> | null = null;

  private prefetched: Record<'gifs' | 'stickers', GiphyItem[] | null> = {
    gifs: null,
    stickers: null,
  };

  constructor(
    private http: HttpClient,
    private sfService: StreamfollowsService
  ) {
    try {
      const stored = localStorage.getItem(this.STICKERS_KEY);
      if (stored) this.customStickers = JSON.parse(stored);
    } catch {
      this.customStickers = [];
    }
    this.customStickers.forEach((s) => (this.savedMarkers[s.url] = true));
    try {
      const storedPacks = localStorage.getItem(this.PACKS_KEY);
      if (storedPacks) this.packs = JSON.parse(storedPacks);
    } catch {
      this.packs = [];
    }
  }

  ngOnInit(): void {
    this.fetchTrending('gifs');
    this.fetchTrending('stickers');
    this.loadStickers();
  }

  private fetchTrending(kind: 'gifs' | 'stickers'): void {
    this.http
      .get<GiphyItem[]>(`${environment.apiUrl}/giphy/trending?kind=${kind}`)
      .subscribe({
        next: (res: GiphyItem[]) => {
          this.prefetched[kind] = res;
          if (this.tab === 'GIFS' && this.gifTab === kind && !this.query.trim()) {
            this.results = res;
            this.loading = false;
          }
        },
        error: () => {
          if (this.tab === 'GIFS') {
            this.error = 'No se pudieron cargar los GIFs. Verifica el backend.';
          }
        }
      });
  }

  private loadStickers(): void {
    this.communityLoading = true;
    this.sfService.getCommunityStickers().subscribe({
      next: (all: Sticker[]) => {
        this.communityStickers = all.filter((s) => s.ownerId !== this.currentUserId);
        this.communityLoading = false;
      },
      error: () => {
        this.communityStickers = [];
        this.communityLoading = false;
      }
    });
    this.sfService.getMyStickers().subscribe({
      next: (mine: any[]) => {
        this.myStickers = mine;
        mine.forEach((s: any) => (this.savedMarkers[s.url] = true));
      },
      error: () => {
        this.myStickers = [];
      }
    });
  }

  /* Una sola lista: propios publicados + favoritos (robados), sin duplicados por URL */
  get showcaseStickers(): GiphyItem[] {
    const seen = new Set<string>();
    const items: GiphyItem[] = [];
    for (const s of this.myStickers) {
      if (!seen.has(s.url)) {
        seen.add(s.url);
        items.push({ url: s.url, kind: s.kind });
      }
    }
    for (const c of this.customStickers) {
      if (!seen.has(c.url)) {
        seen.add(c.url);
        items.push({ ...c });
      }
    }
    return items;
  }

  /* El sticker aparece también publicado por mí (chip globo) o solo como favorito/robado (chip estrella) */
  isPublishedByMe(url: string): boolean {
    return this.myStickers.some((s) => s.url === url);
  }

  removeStickerItem(item: GiphyItem): void {
    const own = this.myStickers.find((s) => s.url === item.url);
    if (own) {
      this.sfService.deleteSticker(own.id).subscribe({
        next: () => {
          this.myStickers = this.myStickers.filter((s) => s.id !== own.id);
          this.communityStickers = this.communityStickers.filter((s) => s.id !== own.id);
          this.removeFavorite(item.url);
        },
        error: () => {
          this.removeFavorite(item.url);
        }
      });
      return;
    }
    this.removeFavorite(item.url);
  }

  private removeFavorite(url: string): void {
    this.customStickers = this.customStickers.filter((s) => s.url !== url);
    this.savedMarkers[url] = false;
    this.persistStickers();
  }

  private ownPressTimer: ReturnType<typeof setTimeout> | null = null;
  private suppressClick = false;
  private ownPressTarget: GiphyItem | null = null;

  /* Click simple usa el sticker de inmediato: se muestra en el feed y queda listo para publicar */
  onStickerClick(s: GiphyItem): void {
    if (this.managerOpen) return;
    this.pick.emit({ type: 'STICKER', url: s.url });
  }

  /* Doble click (desktop) o mantener presionado (móvil): abre la vista completa de gestión */
  manageOwnSticker(s: GiphyItem): void {
    this.openManager(s);
  }

  onOwnPointerDown(s: GiphyItem): void {
    if (this.ownPressTimer) clearTimeout(this.ownPressTimer);
    this.ownPressTarget = s;
    this.ownPressTimer = setTimeout(() => {
      this.suppressClick = true;
      this.openManager(s);
    }, 480);
  }

  onOwnPointerUp(): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    if (this.ownPressTimer) {
      clearTimeout(this.ownPressTimer);
      this.ownPressTimer = null;
    }
  }

  onOwnPointerLeave(): void {
    if (this.ownPressTimer) {
      clearTimeout(this.ownPressTimer);
      this.ownPressTimer = null;
    }
    this.ownPressTarget = null;
  }

  isMineShared(url: string): boolean {
    return this.myStickers.some((s) => s.url === url);
  }

  publishSticker(url: string, kind: 'stickers' | 'gifs'): void {
    if (this.isMineShared(url)) return;
    this.sfService.createSticker({ url, kind }).subscribe({
      next: (created: any) => {
        this.myStickers.unshift(created);
        this.flashUrl = url;
        setTimeout(() => {
          if (this.flashUrl === url) this.flashUrl = null;
        }, 1400);
      },
      error: () => {
        /* el sticker queda en favoritos locales; solo no se comparte con la comunidad */
      }
    });
  }

  removeMySticker(event: Event, id: string): void {
    event.stopPropagation();
    this.sfService.deleteSticker(id).subscribe({
      next: () => {
        const gone = this.myStickers.find((s) => s.id === id);
        this.myStickers = this.myStickers.filter((s) => s.id !== id);
        this.communityStickers = this.communityStickers.filter((s) => s.id !== id);
        if (gone) delete this.savedMarkers[gone.url];
      },
      error: () => {
        /* sin cambios: el backend es la fuente de verdad */
      }
    });
  }

  /* ————— Gestor de sticker: vista completa + opciones ————— */

  openManager(s: GiphyItem): void {
    this.managerSticker = s;
    this.managerMode = 'actions';
    this.managerPackId = null;
    this.creatingPack = false;
    this.addingToPack = false;
    this.newPackName = '';
    this.managerOpen = true;
  }

  closeManager(): void {
    this.managerOpen = false;
    this.managerSticker = null;
    this.managerPackId = null;
    this.creatingPack = false;
    this.addingToPack = false;
    this.newPackName = '';
  }

  /* Nombre legible del sticker gestionado (derivado de su URL) */
  managerStickerName(): string {
    const url = this.managerSticker?.url;
    if (!url) return '';
    return url.split('/').pop()?.split('.')[0] ?? '';
  }

  /* Cerrar el gestor con la tecla Esc (más profesional) */
  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.managerOpen) this.closeManager();
  }

  managerIsFavorite(): boolean {
    return !!this.savedMarkers[this.managerSticker?.url ?? ''];
  }

  /* Acceso directo: añadir / quitar de favoritos (colección local) */
  toggleManagerFavorite(): void {
    const s = this.managerSticker;
    if (!s) return;
    if (this.savedMarkers[s.url]) {
      this.removeFavorite(s.url);
      this.flashUrl = s.url;
      setTimeout(() => {
        if (this.flashUrl === s.url) this.flashUrl = null;
      }, 1400);
    } else {
      this.addFavoriteOnly(s);
    }
  }

  packsOf(url: string): StickerPack[] {
    return this.packs.filter((p) => p.stickerUrls.includes(url));
  }

  isInPack(packId: string, url: string): boolean {
    return this.packs.some((p) => p.id === packId && p.stickerUrls.includes(url));
  }

  /* Acceso directo: crear un paquete nuevo con este sticker */
  confirmCreatePack(): void {
    const name = this.newPackName.trim();
    const s = this.managerSticker;
    if (!s || !name) return;
    const pack: StickerPack = {
      id: `pack-${Date.now()}`,
      name,
      stickerUrls: [s.url],
      createdAt: new Date().toISOString(),
    };
    this.packs.unshift(pack);
    this.persistPacks();
    this.creatingPack = false;
    this.newPackName = '';
    this.openPackView(pack);
  }

  /* Acceso directo: añadir este sticker a un paquete existente (o a todos los paquetes en contexto) */
  toggleStickerInPack(packId: string): void {
    const s = this.managerSticker;
    if (!s) return;
    const pack = this.packs.find((p) => p.id === packId);
    if (!pack) return;
    const idx = pack.stickerUrls.indexOf(s.url);
    if (idx > -1) {
      pack.stickerUrls.splice(idx, 1);
    } else {
      pack.stickerUrls.push(s.url);
    }
    this.persistPacks();
  }

  /* Acceso directo: ver el contenido de un paquete */
  openPackView(pack: StickerPack): void {
    this.managerMode = 'pack';
    this.managerPackId = pack.id;
  }

  managerPack(): StickerPack | null {
    if (!this.managerPackId) return null;
    return this.packs.find((p) => p.id === this.managerPackId) ?? null;
  }

  deletePack(packId: string): void {
    this.packs = this.packs.filter((p) => p.id !== packId);
    this.persistPacks();
    this.managerMode = 'actions';
    this.managerPackId = null;
  }

  removeFromPack(packId: string, url: string): void {
    const pack = this.packs.find((p) => p.id === packId);
    if (!pack) return;
    pack.stickerUrls = pack.stickerUrls.filter((u) => u !== url);
    this.persistPacks();
  }

  /* Usar un sticker directamente desde la vista del paquete */
  pickFromPack(url: string): void {
    this.pick.emit({ type: 'STICKER', url });
    this.closeManager();
  }

  /* Acceso directo: eliminar / quitar de la colección (backend si es propio, local si es robado) */
  removeFromManagerCollection(): void {
    const s = this.managerSticker;
    if (!s) return;
    this.removeStickerItem(s);
    this.closeManager();
    this.flashUrl = s.url;
    setTimeout(() => {
      if (this.flashUrl === s.url) this.flashUrl = null;
    }, 1400);
  }

  private persistPacks(): void {
    try {
      localStorage.setItem(this.PACKS_KEY, JSON.stringify(this.packs));
    } catch {
      /* cuota excedida: los paquetes se conservan en esta sesión */
    }
  }

  setTab(tab: 'MINE' | 'EMOJIS' | 'GIFS'): void {
    this.tab = tab;
    if (tab === 'GIFS') this.applyCachedTrending();
  }

  private applyCachedTrending(): void {
    if (this.query.trim()) return;
    if (this.prefetched[this.gifTab]?.length) {
      this.results = this.prefetched[this.gifTab]!;
      this.loading = false;
    }
  }

  setGifTab(kind: 'gifs' | 'stickers'): void {
    this.gifTab = kind;
    this.query = '';
    if (this.prefetched[kind]?.length) {
      this.results = this.prefetched[kind]!;
      this.loading = false;
      return;
    }
    this.loadGiphy();
  }

  onSearch(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.loadGiphy(), 350);
  }

  loadGiphy(): void {
    const trimmed = this.query.trim();
    if (!trimmed && this.prefetched[this.gifTab]?.length) {
      this.results = this.prefetched[this.gifTab]!;
      this.loading = false;
      return;
    }

    this.loading = true;
    this.error = '';
    const endpoint = trimmed ? 'search' : 'trending';
    const params = `kind=${this.gifTab}${trimmed ? `&q=${encodeURIComponent(trimmed)}` : ''}`;

    this.http.get<GiphyItem[]>(`${environment.apiUrl}/giphy/${endpoint}?${params}`).subscribe({
      next: (res: GiphyItem[]) => {
        this.results = res;
        if (!trimmed) this.prefetched[this.gifTab] = res;
        this.loading = false;
      },
      error: () => {
        this.error = 'No se pudieron cargar los GIFs. Verifica que el backend esté activo.';
        this.loading = false;
      }
    });
  }

  pickEmoji(emoji: string): void {
    this.pick.emit({ type: 'EMOJI', emoji });
  }

  pickMedia(item: GiphyItem): void {
    this.pick.emit({ type: item.kind === 'stickers' ? 'STICKER' : 'GIF', url: item.url });
  }

  pickCommunitySticker(sticker: Sticker): void {
    this.pick.emit({ type: 'STICKER', url: sticker.url });
  }

  /* Click simple: usa el GIF/sticker. Mantener presionado (~500ms): lo guarda, como WhatsApp */
  onGifPointerDown(item: GiphyItem): void {
    if (this.pressTimer) clearTimeout(this.pressTimer);
    this.pressTimer = setTimeout(() => {
      this.suppressClick = true;
      this.toggleSave(item);
      this.publishSticker(item.url, item.kind);
      this.flashUrl = item.url;
      setTimeout(() => {
        if (this.flashUrl === item.url) this.flashUrl = null;
      }, 1400);
    }, 480);
  }

  onGifPointerUp(): void {
    if (this.pressTimer) {
      clearTimeout(this.pressTimer);
      this.pressTimer = null;
    }
  }

  onGifPointerLeave(): void {
    if (this.pressTimer) {
      clearTimeout(this.pressTimer);
      this.pressTimer = null;
    }
  }

  onGifClick(item: GiphyItem): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    this.pickMedia(item);
  }

  /* Puntero para stickers de la comunidad: click usa · mantener → roba y lo añade a Mis stickers al instante */
  onCommunityPointerDown(sticker: Sticker): void {
    if (this.pressTimer) clearTimeout(this.pressTimer);
    this.pressTimer = setTimeout(() => {
      this.suppressClick = true;
      this.addFavoriteOnly({ url: sticker.url, kind: sticker.kind });
      this.flashUrl = sticker.url;
      setTimeout(() => {
        if (this.flashUrl === sticker.url) this.flashUrl = null;
      }, 1400);
    }, 480);
  }

  onCommunityPointerUp(): void {
    if (this.pressTimer) {
      clearTimeout(this.pressTimer);
      this.pressTimer = null;
    }
  }

  onCommunityPointerLeave(): void {
    if (this.pressTimer) {
      clearTimeout(this.pressTimer);
      this.pressTimer = null;
    }
  }

  onCommunityClick(sticker: Sticker): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    this.pickCommunitySticker(sticker);
  }

  isSaved(item: GiphyItem): boolean {
    return !!this.savedMarkers[item.url];
  }

  toggleSave(item: GiphyItem): void {
    this.saveToFavorites(item);
    if (!this.isMineShared(item.url)) {
      this.publishSticker(item.url, item.kind);
    }
  }

  saveToFavorites(item: GiphyItem): void {
    this.savedMarkers[item.url] = !this.savedMarkers[item.url];
    if (this.savedMarkers[item.url]) {
      this.addFavoriteOnly(item);
    } else {
      this.customStickers = this.customStickers.filter((s) => s.url !== item.url);
      this.persistStickers();
    }
  }

  /* Robar un sticker de la comunidad: solo añade (nunca quita con el gesto) */
  private addFavoriteOnly(item: GiphyItem): void {
    if (this.customStickers.some((s) => s.url === item.url)) return;
    this.customStickers.push({ ...item });
    this.savedMarkers[item.url] = true;
    this.persistStickers();
  }

  onCreateSticker(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;

        const canvas = document.createElement('canvas');
        canvas.width = STICKER_SIZE;
        canvas.height = STICKER_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, side, side, 0, 0, STICKER_SIZE, STICKER_SIZE);

        const dataUrl = canvas.toDataURL('image/png');
        const item: GiphyItem = { url: dataUrl, kind: 'stickers' };
        this.customStickers.push(item);
        this.savedMarkers[dataUrl] = true;
        this.persistStickers();
        this.publishSticker(dataUrl, 'stickers');
        this.pick.emit({ type: 'STICKER', url: dataUrl });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  private persistStickers(): void {
    try {
      localStorage.setItem(this.STICKERS_KEY, JSON.stringify(this.customStickers));
    } catch {
      /* cuota excedida: los stickers se conservan en esta sesión */
    }
  }
}