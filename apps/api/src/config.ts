// Configuración validada al arrancar: si falta algo, la API no levanta
export interface AppConfig {
  port: number;
  supabaseUrl: string;
  supabaseKey: string;
  corsOrigins: string[];
  authRedirectUrl: string;
}

export const CONFIG = Symbol('CONFIG');

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const required = (name: string): string => {
    const value = env[name]?.trim();
    if (!value) throw new Error(`Falta la variable de entorno ${name}`);
    return value;
  };
  return {
    port: Number(env.PORT ?? 4000),
    supabaseUrl: required('SUPABASE_URL'),
    supabaseKey: required('SUPABASE_PUBLISHABLE_KEY'),
    corsOrigins: required('CORS_ORIGINS').split(',').map((o) => o.trim()),
    authRedirectUrl: required('AUTH_REDIRECT_URL'),
  };
}
