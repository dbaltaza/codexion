# Graça Labs: site

Homepage estática do estúdio Graça Labs. HTML e CSS, sem frameworks e sem backend. O único JavaScript é `src/motion.js` (~30 linhas): só arranca as animações e, sem ele, a página aparece completa.
Fica nesta pasta para não misturar com o projeto C na raiz do repositório.

## Comandos

Precisa de Node 18 ou mais recente. Não há dependências para instalar.

```sh
npm run preview        # constrói para dist/ e serve em http://localhost:4321
npm run build          # só constrói dist/ (é esta a pasta a publicar)
npm run check          # verifica a página a 360–1920 px (precisa de Playwright)
npm run check:release  # o mesmo, mas falha se faltar o email de contacto
npm run screenshots    # capturas a 1440 px e 390 px em screenshots/
```

O `check` confirma que não há scroll horizontal nem texto cortado, que o H1 ocupa duas linhas no desktop,
que todas as âncoras têm destino, que os links se alcançam por teclado e que a imagem tem `alt`, `width` e `height`.

## Onde editar

| O quê | Onde |
|---|---|
| Textos, título da página, meta descrição | `src/index.html` |
| Cores, tipografia, grelha, curvas e durações de movimento | `src/styles.css` (variáveis no topo) |
| Quando as animações arrancam | `src/motion.js` |
| Email de contacto | `site.config.json` |
| Gravura | `assets/gravura-graca.webp` (1120×740) e `assets/gravura-graca-720.webp` |

**Gravura.** Foi recortada do mockup (`reference/graca-labs-mockup-editorial.png`) com
`scripts/extract-gravura.py`, porque não havia um ficheiro original isolado. O fundo do ficheiro é
ligeiramente mais escuro do que a página e o CSS usa `mix-blend-mode: lighten`, para a gravura assentar
sem retângulo à volta. Se a substituir, mantenha o fundo preto (mais escuro do que `#141413`) e,
se a proporção mudar, atualize `width`/`height` no `<img>`.
Se houver o original em alta resolução, vale a pena exportar uma versão com cerca de 1800 px de
largura: a atual tem 1120 px e fica um pouco suave em ecrãs Retina grandes.

## Movimento

O momento principal é a entrada: a linha do cabeçalho desenha-se, a gravura é "impressa" numa
varredura diagonal, o título sobe linha a linha e a descrição ganha foco. Só começa quando a gravura
está descodificada. Depois disso:

- Ao fazer scroll, a gravura fica ligeiramente para trás. Usa CSS `animation-timeline` e só corre
  onde o browser suporta.
- O processo do Estúdio desenha-se pela ordem das etapas: a régua, depois cada marca, depois cada texto.
- O título "Vamos conversar." sobe quando entra no ecrã.
- No hover, o sublinhado e a seta das ligações reagem.

Com `prefers-reduced-motion: reduce` ou sem JavaScript, tudo aparece no estado final, sem animação.
Para ver a entrada fotograma a fotograma, usar `node scripts/screenshots.mjs --frames`.

## Em falta antes de publicar

- **Email de contacto.** Preencha `"email"` em `site.config.json`. Até lá, a secção Contacto mostra
  um aviso visível e `npm run check:release` falha. Não há formulário.
- **Domínio.** Não está definido, por isso não há `canonical` nem tags Open Graph com URL absoluto.
- Não há analytics nem redes sociais (de propósito).
