# Graça Labs: site

Homepage estática do estúdio Graça Labs, que ajuda empresas a usar IA: auditoria, pôr a funcionar num problema concreto, ensinar a equipa e acompanhar (a automação é um meio, não o que se anuncia). HTML e CSS, sem frameworks e sem backend. O JavaScript (`src/motion.js`) desenha a gravura em ASCII e faz as entradas; sem ele, a página mostra a gravura normal e todo o texto.
Fica nesta pasta para não misturar com o projeto C na raiz do repositório.

## Comandos

Precisa de Node 18 ou mais recente. Não há dependências para instalar.

```sh
npm run preview        # constrói para dist/ e serve em http://localhost:4321
npm run build          # só constrói dist/ (é esta a pasta a publicar)
npm test                # testes da conta do Taxímetro (src/calc-core.js), sem browser
npm run check          # verifica a página a 360–1920 px (precisa de Playwright)
npm run check:release  # o mesmo, mas falha se faltar o endpoint Formspree
npm run screenshots    # capturas a 1440 px e 390 px em screenshots/
```

O `check` confirma que não há scroll horizontal nem texto cortado, que o H1 ocupa duas linhas no desktop,
que todas as âncoras têm destino, que os links se alcançam por teclado e que a imagem tem `alt`, `width` e `height`.

## Onde editar

| O quê | Onde |
|---|---|
| Textos, título da página, meta descrição | `src/index.html` |
| Calculadora (textos e valores iniciais) | `src/calculadora.html`; fórmula em `src/calc.js` |
| Cores, tipografia, grelha, curvas e durações de movimento | `src/styles.css` (variáveis no topo) |
| Quando as animações arrancam | `src/motion.js` |
| Email de contacto | `site.config.json` |
| Gravura (origem do ASCII) | `assets/gravura-graca.webp` (1120×740) |

**Gravura.** Foi recortada do mockup (`reference/graca-labs-mockup-editorial.png`) com
`scripts/extract-gravura.py`, porque não havia um ficheiro original isolado. Para trocar, basta
substituir o WebP: o ASCII é gerado a partir dele. Funciona melhor com traço claro sobre fundo preto.

## Calculadora

`calculadora.html` estima o custo anual do trabalho repetitivo que a IA podia aliviar:
`pessoas × horas/semana × % que a IA alivia × semanas/ano × custo/hora`. Mostra:
- o custo por ano e por mês, as horas e o equivalente em pessoas a tempo inteiro (40 h × as semanas de trabalho por ano);
- o acumulado do ano até ao segundo atual;
- o custo de adiar 3, 6, 12 e 24 meses, em barras ASCII.

A fórmula e os limites estão explicados na própria página. Os últimos valores ficam guardados no
browser de quem os usa (`localStorage`). Os valores iniciais (5 pessoas, 8 h, 22 €/h, 50 %, 45 semanas)
são só ponto de partida e estão nos atributos `value` dos campos.
Os valores também ficam no endereço (`?people=5&hours=8&rate=22&share=50&weeks=45`), para se poder
partilhar uma estimativa; uma ligação destas ganha aos valores guardados. A leitura está em `lerLigacao` (`calc-core.js`).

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
em Lisboa, depois o estuário do Tejo, com a marca na Graça, e por fim as ruas do Largo da Graça, com a igreja a branco. A costa vem do
Natural Earth 1:10m (`assets/mapa-lisboa.json`, gerado por `scripts/extract-map.mjs`). No HTML,
`data-from`/`data-to` são `longitude,latitude,largura em graus` do início e do fim do zoom, e
`data-mark` é o ponto marcado.
As ruas da Fig. 3 vêm do OpenStreetMap (`assets/ruas-graca.json`, gerado por
`scripts/extract-streets.mjs` a partir da API oficial). A atribuição «© OpenStreetMap contributors»
está no rodapé e é obrigatória pela licença ODbL: não a tire enquanto o mapa estiver na página.

Os cartões de «Onde a IA já pode ajudar» (`data-ascii-glyph`) desenham em caracteres o SVG que trazem dentro: o azulejo, o arco e o símbolo do setor, sobre o azul `--azul-fundo`. Sem JS, mostra-se o próprio SVG.

Com `prefers-reduced-motion: reduce`, o ASCII é desenhado uma vez e fica parado, sem entradas animadas.

Paleta (em `src/styles.css`): fundo calcário `#f1ece2`, cartões `#f8f5ef`, tinta `#17140f`, cinzentos
`#57503f` e `#6c6454`, filetes `rgba(23,20,15,.12)` e um único acento, o azul de azulejo `#2c4f9e`
(gravura do topo, foco, marcas do mapa). Motivos próprios: a calçada em "mar largo", o zoom de Portugal
à Igreja da Graça e o Taxímetro. Tipografia: uma só letra, Merriweather (a do logótipo), em títulos e texto; IBM Plex Mono só nos desenhos em ASCII (OFL, Google Fonts; ficheiros em `assets/fonts/`, servidas localmente, sem pedidos externos). No hero, a gravura revela-se ao carregar, as árvores balançam, uma faixa de luz passa e as torres soltam ondas de 5 em 5 s; o cursor acende e baralha os caracteres e a gravura acompanha o rato e o scroll.

Os scripts de verificação servem `dist/` por HTTP local, porque o canvas não pode ler a imagem em `file://`.
Abrir `dist/index.html` diretamente com duplo clique mostra a gravura normal em vez do ASCII: usar `npm run preview`.

## Versão em inglês

`src/en/` tem a mesma página em inglês (`index.html`, `calculator.html`, `contact.html`), com o mesmo CSS e JS.
O JS lê o `lang` da página para os textos e os números (`pt-PT` ou `en-GB`). O botão PT/EN no cabeçalho
liga cada página à sua tradução. Quem mudar texto numa língua deve mudar também na outra.

## Filme de lançamento

**Desatualizado desde 17/12/2026:** o filme e o vídeo demo ainda vendem automação.

`film/index.html` é o filme de 32 s (inglês, 1920×1080, 60 fps, 120 BPM), 100 % determinístico em código com `window.seek(segundos)`, gravura e mapa em ASCII ao vivo e som sintetizado (`-14 LUFS`).
Abre-se no browser com controlos interativos (Espaço, ←/→, R); `npm run film` sintetiza o áudio e exporta `film/graca-labs-launch-en-16x9.mp4`
(precisa de `ffmpeg` e Chromium headless). O mapa de ritmo está em `film/BEATMAP.md` e os dados verificados em `film/facts.md`. Todos os números vêm do site:
a escala do zoom (`×1` a `×2 500`) e o exemplo do Taxímetro (5 pessoas, 8 h, 22 €/h, 50 %, 45 semanas → 19 800 €).

## Contacto e publicação

- **Pedidos de auditoria.** Configure o URL público `https://formspree.io/f/…` em `formspreeEndpoint`
  no `site.config.json` ou em `GRACA_FORMSPREE_ENDPOINT` no ambiente do build. O formulário envia
  nome, email profissional, descrição e a estimativa do Taxímetro (quando disponível) ao Formspree.
  Configure `gracalabs@gmail.com` como destinatário no Formspree. O link de email continua disponível.
- **Marcação direta.** Se existir um evento de 15 minutos no Cal.com, o respetivo URL em `bookingUrl`
  acrescenta um link na página de contacto.
- **Domínio.** Não está definido, por isso não há `canonical` nem tags Open Graph com URL absoluto.
- Não há analytics nem redes sociais (de propósito).
