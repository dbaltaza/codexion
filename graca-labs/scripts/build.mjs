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
const e = email.trim();
const slot = '<!-- @contact-form: preenchido no build a partir de site.config.json -->';

// com email: um formulário que abre o programa de email com a mensagem escrita (não há servidor)
// sem email: uma nota honesta, nunca um formulário que não envia
const block = valid
  ? `<form class="cform" id="cform" action="mailto:${e}" method="post" enctype="text/plain" data-email="${e}">
            <div class="cform__field"><label for="f-nome">Nome</label><input id="f-nome" name="nome" autocomplete="name" placeholder="Ana Silva" required></div>
            <div class="cform__field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="ana@empresa.pt" required></div>
            <div class="cform__field"><label for="f-empresa">Empresa <span>(opcional)</span></label><input id="f-empresa" name="empresa" autocomplete="organization" placeholder="Empresa, Lda."></div>
            <div class="cform__field"><label for="f-msg">O que se repete na equipa?</label><textarea id="f-msg" name="mensagem" rows="5" placeholder="Todas as semanas copiamos as faturas do email para o programa de contabilidade…" required></textarea></div>
            <button class="button cform__send" type="submit">Enviar mensagem <span aria-hidden="true">↗</span></button>
            <p class="cform__hint">Abre o seu programa de email com a mensagem pronta, para ${e}.</p>
          </form>
          <script src="contact.js" defer></script>`
  : `<div class="cform cform--pending contact-pending">
            <p class="cform__title">O formulário chega em breve.</p>
            <p class="cform__text">Ainda não temos um email público para onde enviar mensagens, e não pomos aqui um formulário que não envia. Quando houver, aparece neste sítio.</p>
            <p class="cform__k">Para a primeira conversa, ajuda ter à mão</p>
            <ul class="talk__list">
              <li>Que tarefa se repete, e quem a faz</li>
              <li>Quantas horas leva por semana</li>
              <li>Em que sistemas estão os dados</li>
            </ul>
          </div>
          <!-- falta o email em site.config.json; npm run check -- --release falha até existir -->`;

const slotEn = '<!-- @contact-form-en: filled in at build time from site.config.json -->';
const blockEn = valid
  ? `<form class="cform" id="cform" action="mailto:${e}" method="post" enctype="text/plain" data-email="${e}">
            <div class="cform__field"><label for="f-nome">Name</label><input id="f-nome" name="nome" autocomplete="name" placeholder="Jane Smith" required></div>
            <div class="cform__field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="jane@company.com" required></div>
            <div class="cform__field"><label for="f-empresa">Company <span>(optional)</span></label><input id="f-empresa" name="empresa" autocomplete="organization" placeholder="Company Ltd"></div>
            <div class="cform__field"><label for="f-msg">What keeps repeating in your team?</label><textarea id="f-msg" name="mensagem" rows="5" placeholder="Every week we copy invoices from email into the accounting software…" required></textarea></div>
            <button class="button cform__send" type="submit">Send message <span aria-hidden="true">↗</span></button>
            <p class="cform__hint">Opens your email app with the message ready, addressed to ${e}.</p>
          </form>
          <script src="../contact.js" defer></script>`
  : `<div class="cform cform--pending contact-pending">
            <p class="cform__title">The form is coming soon.</p>
            <p class="cform__text">We don’t have a public email address to send messages to yet, and we won’t put up a form that doesn’t send. When we do, it will appear right here.</p>
            <p class="cform__k">For a first conversation, it helps to have</p>
            <ul class="talk__list">
              <li>Which task repeats, and who does it</li>
              <li>How many hours it takes each week</li>
              <li>Which systems hold the data</li>
            </ul>
          </div>`;

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(src, dist, { recursive: true });
cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true });

const page = readFileSync(join(src, 'contacto.html'), 'utf8');
if (!page.includes(slot)) throw new Error('Marcador do formulário não encontrado em src/contacto.html');
writeFileSync(join(dist, 'contacto.html'), page.replace(slot, block));
const pageEn = readFileSync(join(src, 'en', 'contact.html'), 'utf8');
if (!pageEn.includes(slotEn)) throw new Error('Form marker not found in src/en/contact.html');
writeFileSync(join(dist, 'en', 'contact.html'), pageEn.replace(slotEn, blockEn));
if (!valid) rmSync(join(dist, 'contact.js'), { force: true });

console.log(valid ? `build ok → dist/ (email: ${email.trim()})`
                  : 'build ok → dist/  ⚠ falta o email em site.config.json (a página de contacto mostra um aviso)');
