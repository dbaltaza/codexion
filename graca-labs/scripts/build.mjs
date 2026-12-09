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

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(src, dist, { recursive: true });
cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true });

const page = readFileSync(join(src, 'contacto.html'), 'utf8');
if (!page.includes(slot)) throw new Error('Marcador do formulário não encontrado em src/contacto.html');
writeFileSync(join(dist, 'contacto.html'), page.replace(slot, block));
if (!valid) rmSync(join(dist, 'contact.js'), { force: true });

console.log(valid ? `build ok → dist/ (email: ${email.trim()})`
                  : 'build ok → dist/  ⚠ falta o email em site.config.json (a página de contacto mostra um aviso)');
