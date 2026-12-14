import { Global, Inject, Injectable, Module } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppConfig, CONFIG, loadConfig } from './config.js';

// La API nunca usa service_role: actúa con el token del usuario y RLS sigue aplicando
@Injectable()
export class SupabaseService {
  private readonly anon: SupabaseClient;

  constructor(@Inject(CONFIG) private readonly config: AppConfig) {
    this.anon = this.create();
  }

  client(token?: string): SupabaseClient {
    return token ? this.create(token) : this.anon;
  }

  /** Cliente sin estado para flujos de autenticación (nunca compartido entre usuarios) */
  authClient(): SupabaseClient {
    return this.create();
  }

  private create(token?: string): SupabaseClient {
    return createClient(this.config.supabaseUrl, this.config.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    });
  }
}

@Global()
@Module({
  providers: [{ provide: CONFIG, useFactory: () => loadConfig() }, SupabaseService],
  exports: [CONFIG, SupabaseService],
})
export class CoreModule {}
