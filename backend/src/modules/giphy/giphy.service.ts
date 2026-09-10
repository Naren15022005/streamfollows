import { Injectable, BadRequestException } from '@nestjs/common';

interface GiphyItem {
  images: { fixed_width: { url: string } };
}

export type GiphyKind = 'gifs' | 'stickers';

@Injectable()
export class GiphyService {
  private readonly GIPHY_BASE = 'https://api.giphy.com/v1';

  async search(kind: GiphyKind, query?: string): Promise<{ url: string; kind: GiphyKind }[]> {
    const apiKey = process.env.GIPHY_API_KEY;
    if (!apiKey) {
      throw new BadRequestException('GIPHY_API_KEY no configurada en backend/.env');
    }

    const params = new URLSearchParams({
      api_key: apiKey,
      limit: '28',
      rating: 'g',
    });
    if (query && query.trim()) {
      params.set('q', query.trim());
    }

    const endpoint = query && query.trim() ? 'search' : 'trending';
    const response = await fetch(`${this.GIPHY_BASE}/${kind}/${endpoint}?${params.toString()}`);
    if (!response.ok) {
      throw new BadRequestException(`Giphy respondió con error ${response.status}`);
    }

    const data = (await response.json()) as { data: GiphyItem[] };
    return (data.data || []).map((item) => ({
      url: item.images.fixed_width.url,
      kind,
    }));
  }
}