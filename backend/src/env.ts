import * as fs from 'fs';
import * as path from 'path';

/**
 * Carga el archivo .env como variables de entorno sin depender de dotenv.
 * Solo define variables que aún no existan en process.env.
 */
export function loadEnv(file = '.env'): void {
  const abs = path.resolve(process.cwd(), file);
  if (!fs.existsSync(abs)) return;

  const content = fs.readFileSync(abs, 'utf8');
  for (const line of content.split('\n')) {
    const match = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const key = match[1];
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}