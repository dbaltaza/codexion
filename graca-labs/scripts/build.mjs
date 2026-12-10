// Copia src/ para dist/ e gera os formulários a partir de site.config.json.
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const dist = join(root, 'dist');
const {
  email = '', formspreeEndpoint = '', bookingUrl = '',
} = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));

const endpoint = (process.env.GRACA_FORMSPREE_ENDPOINT || formspreeEndpoint).trim();
const booking = bookingUrl.trim();
const address = email.trim();
const safeAddress = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(address)
  ? address.replaceAll('&', '&amp;') : '';
if (endpoint && !/^https:\/\/formspree\.io\/f\/[a-z\d]+$/i.test(endpoint)) {
  throw new Error('formspreeEndpoint must be the public https://formspree.io/f/... URL.');
}
if (booking && !/^https:\/\/cal\.com\/[a-z\d_.-]+\/[a-z\d_.-]+\/?$/i.test(booking)) {
  throw new Error('bookingUrl must be the public Cal.com event URL.');
}

const pages = [
  {
    path: 'contacto.html',
    slot: '<!-- @contact-form: preenchido no build a partir de site.config.json -->',
    script: 'contact.js',
    name: 'Nome', nameExample: 'Ana Silva',
    email: 'Email profissional', emailExample: 'ana@empresa.pt',
    message: 'Que tarefa ocupa mais tempo neste momento?',
    messageExample: 'Todas as semanas copiamos as faturas do email para o programa de contabilidade…',
    submit: 'Pedir auditoria',
    book: 'Ou marque já 15 minutos',
    fallback: 'Também pode escrever para',
    pending: 'Conte-nos a tarefa por email.',
    pendingNote: 'Bastam umas linhas: que tarefa é, com que frequência acontece e que programas usa.',
    pendingButton: 'Enviar email', pendingOr: 'ou escreva para',
    mailSubject: 'Pedido de auditoria',
    mailBody: 'A tarefa:\n\nCom que frequência acontece:\n\nProgramas que usa:\n',
  },
  {
    path: 'en/contact.html',
    slot: '<!-- @contact-form-en: filled in at build time from site.config.json -->',
    script: '../contact.js',
    name: 'Name', nameExample: 'Jane Smith',
    email: 'Work email', emailExample: 'jane@company.com',
    message: 'What task wastes the most time right now?',
    messageExample: 'Every week we copy invoices from email into the accounting software…',
    submit: 'Request an audit',
    book: 'Or pick a 15-minute slot directly',
    fallback: 'You can also email',
    pending: 'Tell us about the task by email.',
    pendingNote: 'A few lines are enough: what the task is, how often it happens and which tools it touches.',
    pendingButton: 'Email us', pendingOr: 'or write to',
    mailSubject: 'Audit request',
    mailBody: 'The task:\n\nHow often it happens:\n\nTools involved:\n',
  },
];

function contactBlock(copy) {
  const links = `
            ${booking ? `<p><a href="${booking}">${copy.book}</a></p>` : ''}
            ${safeAddress ? `<p>${endpoint ? copy.fallback + ' ' : ''}<a href="mailto:${safeAddress}">${safeAddress}</a></p>` : ''}`;

  if (!endpoint) {
    // sem formulário: um email já com assunto e as três perguntas que interessam
    const mail = `mailto:${safeAddress}?subject=${encodeURIComponent(copy.mailSubject)}&amp;body=${encodeURIComponent(copy.mailBody)}`;
    return `<div class="contact-pending">
            <p class="cform__title">${copy.pending}</p>
            <p class="contact-pending__note">${copy.pendingNote}</p>
            ${safeAddress ? `<p class="contact-pending__actions"><a class="button" href="${mail}">${copy.pendingButton}</a> <span>${copy.pendingOr} <a href="mailto:${safeAddress}">${safeAddress}</a></span></p>` : ''}
            ${booking ? `<p class="cform__links"><a href="${booking}">${copy.book}</a></p>` : ''}
          </div>`;
  }

  return `<form class="cform" id="cform" action="${endpoint}" method="post">
            <fieldset class="cform__fields">
              <div class="cform__field"><label for="f-nome">${copy.name}</label><input id="f-nome" name="name" autocomplete="name" placeholder="${copy.nameExample}" maxlength="120" required></div>
              <div class="cform__field"><label for="f-email">${copy.email}</label><input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="${copy.emailExample}" maxlength="254" required></div>
              <div class="cform__field"><label for="f-msg">${copy.message}</label><textarea id="f-msg" name="message" rows="5" placeholder="${copy.messageExample}" maxlength="2000" required></textarea></div>
              <p class="cform__hint" id="cform-estimate" hidden></p>
              <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" hidden>
              <button class="button cform__send" type="submit">${copy.submit}</button>
            </fieldset>
            <div class="cform__links">
              <p class="cform__status" id="cform-status" role="status" tabindex="-1"></p>
              ${links}
            </div>
          </form>
          <script src="${copy.script}" defer></script>`;
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(src, dist, { recursive: true });
cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true });

for (const copy of pages) {
  const page = readFileSync(join(src, copy.path), 'utf8');
  if (!page.includes(copy.slot)) throw new Error(`Form marker not found in src/${copy.path}`);
  writeFileSync(join(dist, copy.path), page.replace(copy.slot, () => contactBlock(copy)));
}

console.log(endpoint ? 'build ok → dist/ (Formspree)' : 'build ok → dist/ (contacto por email até configurar o Formspree)');
