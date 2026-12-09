# Graça Labs: site

Homepage estática do estúdio Graça Labs. HTML e CSS, sem frameworks e sem backend. O JavaScript (`src/motion.js`) desenha a gravura em ASCII e faz as entradas; sem ele, a página mostra a gravura normal e todo o texto.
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
| Gravura (origem do ASCII) | `assets/gravura-graca.webp` (1120×740) |

**Gravura.** Foi recortada do mockup (`reference/graca-labs-mockup-editorial.png`) com
`scripts/extract-gravura.py`, porque não havia um ficheiro original isolado. Para trocar, basta
substituir o WebP: o ASCII é gerado a partir dele. Funciona melhor com traço claro sobre fundo preto.

## Gravura em ASCII e movimento

O fundo do hero e as três figuras do Estúdio são a gravura (`assets/gravura-graca.webp`) redesenhada
em caracteres monoespaçados no browser. A escala vai de `' .:-=+*LG#%@'`, com o G e o L de Graça Labs.
Os caracteres cintilam devagar e acendem à volta do cursor no hero. A animação corre a cerca de 15 fps,
só quando a figura está visível e o separador está ativo.

Afinações em `src/motion.js`:
- `RAMP`: os caracteres, do mais claro ao mais denso.
- `cols`: densidade, 300 colunas no desktop e 150 no telemóvel.
- `data-crop="x,y,largura,altura"` no HTML: que parte da gravura cada figura mostra (frações de 0 a 1).

As Fig. 1 e 2 são mapas em ASCII que fazem zoom quando entram no ecrã: primeiro Portugal, com uma marca
em Lisboa, e depois o estuário do Tejo, com a marca na Graça. A Fig. 3 é a igreja. A costa vem do
Natural Earth 1:10m (`assets/mapa-lisboa.json`, gerado por `scripts/extract-map.mjs`). No HTML,
`data-from`/`data-to` são `longitude,latitude,largura em graus` do início e do fim do zoom, e
`data-mark` é o ponto marcado.

Com `prefers-reduced-motion: reduce`, o ASCII é desenhado uma vez e fica parado, sem entradas animadas.

Paleta (em `src/styles.css`): fundo `#080a0b`, texto `#fafafa`, cinzentos `#a3a3a3`, `#737373` e `#525252`,
filetes `rgba(255,255,255,.08)`. A fonte é a de sistema (SF em Apple) e o ASCII usa a monoespaçada do sistema.

Os scripts de verificação servem `dist/` por HTTP local, porque o canvas não pode ler a imagem em `file://`.
Abrir `dist/index.html` diretamente com duplo clique mostra a gravura normal em vez do ASCII: usar `npm run preview`.

## Em falta antes de publicar

- **Email de contacto.** Preencha `"email"` em `site.config.json`. Até lá, a secção Contacto mostra
  um aviso visível e `npm run check:release` falha. Não há formulário.
- **Domínio.** Não está definido, por isso não há `canonical` nem tags Open Graph com URL absoluto.
- Não há analytics nem redes sociais (de propósito).
