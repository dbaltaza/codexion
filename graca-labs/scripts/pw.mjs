// Carrega o Playwright instalado globalmente (não é dependência do site).
import { createRequire } from 'node:module';
export function loadPlaywright() {
  try { return createRequire(import.meta.url)('playwright'); }
  catch { console.error('Playwright não encontrado. Instale com: npm i -D playwright && npx playwright install chromium'); process.exit(2); }
}
