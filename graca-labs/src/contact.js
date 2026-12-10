// Envia o pedido ao Formspree sem sair da página.
(() => {
  const form = document.getElementById('cform');
  if (!form) return;
  const en = document.documentElement.lang.startsWith('en');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.hash.slice(1));
  const hours = params.get('annual-hours') || '';
  const cost = params.get('annual-cost') || '';
  let estimate = '';
  if (/^\d{1,8}$/.test(hours) && /^\d{1,11}$/.test(cost)) {
    const locale = en ? 'en-GB' : 'pt-PT';
    const time = new Intl.NumberFormat(locale, { useGrouping: 'always' }).format(Number(hours));
    const money = new Intl.NumberFormat(locale, {
      style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always',
    }).format(Number(cost));
    estimate = en
      ? `The Meter estimate · ${time} h per year · ${money} per year`
      : `Estimativa do Taxímetro · ${time} h por ano · ${money} por ano`;
    const summary = document.getElementById('cform-estimate');
    summary.textContent = estimate;
    summary.hidden = false;
    document.querySelector('.site-header__side .lang').hash = params.toString();
  }

  const fields = form.querySelector('fieldset');
  const status = document.getElementById('cform-status');
  const messages = en ? {
    sending: 'Sending your request…',
    success: 'Request sent. We’ll reply to your work email to arrange the audit.',
    failure: 'We couldn’t confirm delivery. Try again or email us below.',
    limited: 'Too many requests. Wait a minute and try again, or email us below.',
  } : {
    sending: 'A enviar o seu pedido…',
    success: 'Pedido enviado. Vamos responder para o seu email profissional para marcar a auditoria.',
    failure: 'Não foi possível confirmar o envio. Tente novamente ou use o email abaixo.',
    limited: 'Demasiados pedidos. Aguarde um minuto e tente novamente ou use o email abaixo.',
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (fields.disabled || fields.hidden) return;

    const data = new FormData(form);
    if (estimate) data.set('roi_estimate', estimate);
    fields.disabled = true;
    status.textContent = messages.sending;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
        signal: controller.signal,
      });
      if (response.ok) {
        if (!calm) { fields.classList.add('is-sent'); await new Promise(r => setTimeout(r, 250)); }
        fields.hidden = true;
        form.reset();
        status.textContent = messages.success;
        status.classList.add('is-success');
      } else {
        status.textContent = response.status === 429 ? messages.limited : messages.failure;
      }
    } catch {
      status.textContent = messages.failure;
    } finally {
      clearTimeout(timer);
      fields.disabled = false;
      status.focus();
    }
  });
})();
