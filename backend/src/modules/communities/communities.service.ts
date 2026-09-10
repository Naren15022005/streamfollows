import { Injectable, NotFoundException } from '@nestjs/common';

export interface Community {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  bannerUrl?: string;
  membersCount: number;
  category: string;
  isJoined?: boolean;
}

@Injectable()
export class CommunitiesService {
  private communities: Community[] = [
    {
      id: 'com-1',
      name: 'Kick Streamers',
      slug: 'kickstreamers',
      description: 'Comunidad de creadores en vivo en Kick. Raids, co-streaming y apoyo recíproco.',
      icon: 'fa-bolt',
      bannerUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1000&q=80',
      membersCount: 1420,
      category: 'Streamers'
    },
    {
      id: 'com-2',
      name: 'Laravel Devs',
      slug: 'laravel-devs',
      description: 'Programadores y desarrolladores web construyendo proyectos en Laravel, Vue y Angular.',
      icon: 'fa-code',
      bannerUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1000&q=80',
      membersCount: 890,
      category: 'Programación'
    },
    {
      id: 'com-3',
      name: 'Minecraft Creators',
      slug: 'minecraft',
      description: 'Creadores de contenido de Minecraft survival, mods, minijuegos y servidores.',
      icon: 'fa-cubes',
      bannerUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1000&q=80',
      membersCount: 2150,
      category: 'Gaming'
    },
    {
      id: 'com-4',
      name: 'VTubers ES',
      slug: 'vtubers-es',
      description: 'Comunidad de VTubers de habla hispana. Modelos 2D/3D, rigs y colaboración.',
      icon: 'fa-ghost',
      membersCount: 650,
      category: 'VTubers'
    },
    {
      id: 'com-5',
      name: 'IA para Creadores',
      slug: 'ia-creadores',
      description: 'Herramientas de IA para automatizar edición, miniaturas, guiones y SEO.',
      icon: 'fa-robot',
      membersCount: 1100,
      category: 'IA'
    }
  ];

  async findAll(): Promise<Community[]> {
    return this.communities;
  }

  async findBySlug(slug: string): Promise<Community> {
    const community = this.communities.find((c) => c.slug.toLowerCase() === slug.toLowerCase());
    if (!community) {
      throw new NotFoundException(`Comunidad /c/${slug} no encontrada`);
    }
    return community;
  }

  async joinCommunity(slug: string): Promise<Community> {
    const community = await this.findBySlug(slug);
    community.membersCount += 1;
    community.isJoined = true;
    return community;
  }
}
