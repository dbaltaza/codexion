# Graça Labs: site

Homepage estática do estúdio Graça Labs. HTML e CSS, sem frameworks, sem JavaScript no browser e sem backend.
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
| Cores, tipografia, grelha | `src/styles.css` (variáveis no topo) |
| Email de contacto | `site.config.json` |
| Gravura | `assets/gravura-graca.webp` (1120×740) e `assets/gravura-graca-720.webp` |

**Gravura.** Foi recortada do mockup (`reference/graca-labs-mockup-editorial.png`) com
`scripts/extract-gravura.py`, porque não havia um ficheiro original isolado. O fundo do ficheiro é
ligeiramente mais escuro do que a página e o CSS usa `mix-blend-mode: lighten`, para a gravura assentar
sem retângulo à volta. Se a substituir, mantenha o fundo preto (mais escuro do que `#141413`) e,
se a proporção mudar, atualize `width`/`height` no `<img>`.
Se houver o original em alta resolução, vale a pena exportar uma versão com cerca de 1800 px de
largura: a atual tem 1120 px e fica um pouco suave em ecrãs Retina grandes.

## Em falta antes de publicar

- **Email de contacto.** Preencha `"email"` em `site.config.json`. Até lá, a secção Contacto mostra
  um aviso visível e `npm run check:release` falha. Não há formulário.
- **Domínio.** Não está definido, por isso não há `canonical` nem tags Open Graph com URL absoluto.
- Não há analytics nem redes sociais (de propósito).
