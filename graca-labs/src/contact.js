// Formulário de contacto: sem servidor. Valida no browser e abre o programa de email
// com a mensagem já escrita. Só é incluído quando há email em site.config.json.
(() => {
  const form = document.getElementById('cform');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const v = n => form.elements[n].value.trim();
    const en = document.documentElement.lang.startsWith('en');
    const subject = `${en ? 'Conversation with Graça Labs' : 'Conversa com a Graça Labs'}${v('empresa') ? ` · ${v('empresa')}` : ''}`;
    const body = `${v('mensagem')}\n\n${v('nome')}${v('empresa') ? `, ${v('empresa')}` : ''}\n${v('email')}`;
    location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
})();
