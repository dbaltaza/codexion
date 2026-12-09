// Copia src/ para dist/ e preenche o email de contacto a partir de site.config.json.
// Sem dependências: só Node 18+.
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const dist = join(root, 'dist');
const { email = '' } = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));

const valid = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email.trim());
const slot = '<!-- @contact-email: preenchido no build a partir de site.config.json -->';

const block = valid
  ? `<a class="contact-line" href="mailto:${email.trim()}"><span class="contact-line__k">Email</span><span class="contact-line__v">${email.trim()} <span class="contact-line__arrow" aria-hidden="true">↗</span></span></a>`
  : `<div class="contact-line contact-line--pending contact-pending"><span class="contact-line__k">Email</span><span class="contact-line__v">Em breve</span><p class="contact-line__note">Ainda não temos email público. Quando houver, aparece aqui.</p></div>
          <!-- falta o email em site.config.json; npm run check -- --release falha até existir -->`;

const slotCalc = '<!-- @contact-email-calc: preenchido no build a partir de site.config.json -->';
const blockCalc = valid
  ? `<a class="button" href="mailto:${email.trim()}">Vamos conversar <span aria-hidden="true">↗</span></a>`
  : `<p class="contact__text">Ainda não temos email público. Estes números ficam guardados neste browser até voltar.</p>`;

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(src, dist, { recursive: true });
cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true });

const html = readFileSync(join(src, 'index.html'), 'utf8');
if (!html.includes(slot)) throw new Error('Marcador do email não encontrado em src/index.html');
writeFileSync(join(dist, 'index.html'), html.replace(slot, block));
const calc = readFileSync(join(src, 'calculadora.html'), 'utf8');
if (!calc.includes(slotCalc)) throw new Error('Marcador do email não encontrado em src/calculadora.html');
writeFileSync(join(dist, 'calculadora.html'), calc.replace(slotCalc, blockCalc));

console.log(valid ? `build ok → dist/ (email: ${email.trim()})`
                  : 'build ok → dist/  ⚠ falta o email em site.config.json (a secção Contacto mostra um aviso)');
