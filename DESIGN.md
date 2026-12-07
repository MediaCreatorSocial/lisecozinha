# DESIGN.md — Lise Cozinha · identidade pública

Fonte de verdade: `Card_pio_Lise_Cozinha_compressed_1_1_0yaa.pdf` (cardápio oficial,
3 páginas) + briefing em `Conte_do_colado_0_g0jk.txt`. Nenhum preço ou prato foi
inventado: todos vêm do `P`/`NOV` que já existiam nos arquivos e do PDF.

## 1. Tokens (exatos, não aproximar)

```css
--bg: #FFFBF3;            /* fundo papel creme */
--surface: #FCF5E5;       /* cards suaves / caixas */
--orange: #F06838;        /* Frango, Peixe, CTAs principais */
--orange-border: #F7B195; /* borda fina dos cards / campos */
--green: #339653;         /* Carne bovina, destaques de combo */
--green-dark: #1F663A;    /* Porco, selos, textos de alto contraste */
--lime: #E2DB56;          /* selos, marca-texto, faixa Retiradas e Entregas */
```

Aliases de compatibilidade com o JS gerado (não remover): `--or`, `--gr`,
`--gd`, `--cr`, `--ln`, `--yl`, `--ink`, `--mut`, `--od`.

## 2. Tipografia

Google Fonts (um único `<link>` nas 3 páginas):

```
Sora 300 · 400 · 600 · 700 · 800
Shantell Sans 700
```

- **Sora 300** — títulos leves, como “Cardápio” e os `h1`/`h2` das páginas.
  A palavra de ênfase dentro do título vai em **Sora 800** (ex.: “saudáveis” em
  laranja no `h1` da index).
- **Sora 700/800 + `font-variant-numeric: tabular-nums`** — números dos pratos
  (`01`, `02`…), preços, totais, quantidades e os degraus `06 / 10 / 20 / 30`.
- **Sora 400** — descrições e textos corridos. **Sora 600/700** — rótulos,
  botões e chips.
- **Shantell Sans 700 (fonte display)** — só dentro dos adesivos/etiquetas:
  “Pratos com Frango”, “Pratos com Carne bovina”, “Pratos com Porco”,
  “Pratos com Peixe”, “Retiradas e Entregas”, “Cardápio” (hero do cardápio) e
  os selos do hero da index.
  - Decisão: Shantell Sans 700 foi escolhida em vez de Gochi Hand (só tem peso
    400, fina demais para reproduzir o letreiro encorpado do PDF) e de Caveat
    (caligráfica fina, some em tamanhos pequenos). Shantell tem peso 700,
    traço manual irregular e presença — é a que mais se aproxima do “Frango” /
    “Carne bovina” / “por favor!” do cardápio impresso. Fallback: `cursive`.

## 3. Adesivos / etiquetas (`.stk`, `.seal`)

- Adesivo = fundo sólido (laranja, verde-escuro ou lima), cantos 10–12px,
  texto branco (ou verde-escuro sobre lima), rotação leve: **-2deg a 1.5deg**
  (nunca mais que isso, para não estourar no mobile).
- `.seal` = selo redondo 62px, borda tracejada branca por dentro, texto Sora
  700 11px centralizado: “Sem lactose” (laranja) e “Sem glúten” (verde-escuro),
  inclinados -4deg / 3deg. Ao lado, o adesivo lima “Todos os pratos são sem
  glúten e sem lactose”.
- Marca-texto lima: `background: linear-gradient(transparent 55%, #E2DB56 55%)`
  aplicado aos números dos kits (`06 / 10 / 20 / 30`), aos degraus ativos da
  escada de desconto (`.lad span.on b`) e ao selo “Sem lactose / Sem glúten”.

## 4. Ondinha SVG (`.wave`, const `WAVE` no JS)

Linha ondulada sutil ligando número do prato ao preço, como no PDF:

```html
<svg class="wave" viewBox="0 0 60 6" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 3q7.5-3 15 0t15 0 15 0 15 0" fill="none"
        stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
</svg>
```

- Usada em `.dish-line` (cardápio: `nº + ondinha + preço`; index/novidades:
  `código + ondinha + preço`). `flex: 1`, cor `currentColor` (laranja no card
  limpo, branca no card destaque). `preserveAspectRatio="none"` para esticar
  sem deformar o traço.

## 5. Cards — ritmo visual

- **Card limpo:** fundo `#FFFBF3`/`#FCF5E5`, borda fina 1.5px na cor da
  categoria (laranja-claro p/ Frango e Peixe, verde-claro p/ Carne,
  verde-escuro-claro p/ Porco), foto real `aspect-ratio: 4/3`, `loading="lazy"`.
- **Card destaque (preenchido):** fundo sólido `#F06838` (Frango/Peixe),
  `#339653` (Carne) ou `#1F663A` (Porco), texto branco e foto real.
  - Cardápio: 1 a cada 4 cards (`i % 4 == 1` no `grid()`), cor pela categoria.
  - Index / Novidades: `:nth-child(3n+2)` em laranja via CSS.
- Cabeçalho de categoria (`.cat-hero`, só no cardápio): foto real em
  `aspect-ratio: 16/8.5` + adesivo grande Shantell (“Pratos com Frango”) +
  adesivo lima com a contagem real (“19 opções”). A contagem é calculada do
  array `P` — nunca digitada à mão.
- **Proibido:** blobs decorativos, gradientes radiais, gradientes de overlay
  sobre foto, emojis como ícones. Ícones são SVG de traço (carrinho, coração,
  questionário) ou texto. Emojis só permanecem dentro do **texto da mensagem
  de WhatsApp** (`msg()` / `wpp()`), que é conteúdo da mensagem, não ícone de
  interface — o formato original foi preservado de propósito.

## 6. Mobile-first (360–430px, 95% do tráfego)

- `html, body { overflow-x: clip }`, `* { min-width: 0 }`, imagens
  `max-width: 100%`. Selos e preços com `white-space` controlado para nunca
  estourar em 375px.
- Botões e áreas de toque: mínimo **44×44px**. Stepper `+` vira `- 1 +` com
  micro-animação de ~160ms (`.st b { animation: pop .16s }`), sem bounce.
- **Barra fixa inferior do cardápio (`#cb`):** branca, borda laranja, mostra
  quantidade + texto gamificado do desconto (“Faltam 2 marmitas para 5% OFF”,
  vindo de `hint()`), barrinha de progresso (`#cbf`) e total + selo
  “Ver pedido”. Tocar abre o carrinho.
- **Bottom sheet (`#sh .pn`):** carrinho e identificação por telefone sobem
  de baixo, `max-height: 92vh`, cantos superiores 24px, alça de arraste
  (`::before`), nunca modal central.
- **Chips sticky (`.tb`):** barra horizontal deslizável sob o header, com as
  categorias (Tudo, Novidades, Frango, Carne, Porco, Peixe, Caldos e sopas).
- **Index, primeira dobra:** logo, adesivos “Sem glúten e sem lactose” /
  “Criadas por nutricionista”, `h1` leve, foto real apetitosa, selos
  redondos e CTA “Montar meu pedido”.
- Fotos com `aspect-ratio` fixo e `loading="lazy"` (zero CLS).

## 7. Estrutura dos arquivos

| Arquivo | Papel |
|---|---|
| `styles.css` | Único CSS das 3 páginas públicas. Escopo por página via `<body class="page-index / page-cardapio / page-quest">` — necessário porque `.card`, `.sec`, `.send` e `.bar` têm sentidos diferentes entre as páginas. |
| `index.html` | Vitrine + calculadora + kits + categorias + novidades + entrega + FAQ. |
| `cardapio.html` | Loja. `grid()` gera os cards; `catHero()` atualiza o cabeçalho da categoria ativa. |
| `questionario.html` | Preferências alimentares. Ícones das seções são SVG (`ICONS`), não emoji. |
| `sistema.html`, `schema.sql`, `config.js` | **Intocados** nesta etapa. |

## 8. O que foi preservado (lógica, 100%)

Calculadora de economia e `tier()` (3/5/8/10%); kits 6/10/20/30; modo kit
via URL (`?kit=10`, `?cat=`, `?add=`); busca de cliente por telefone no
Supabase (`web_buscar_cliente`, limite e `dica`); repetir último pedido
(`localStorage lise_last`); carrinho em `localStorage`; envio para WhatsApp
(`msg()`); geração de PDF no questionário (`prefPDF`, jsPDF); fotos reais de
`img/` e `logo.png`; todos os `id`s e nomes de funções JS. Mudanças no JS
foram só de **texto visível** (remoção de emojis da interface) e de
**template** (ondinha, card destaque, `catHero`, foto do Porco, fotos das
novidades) — nenhum fluxo foi alterado.

## 8. Fotos novas (2026-12-07) — catálogo e selo ATENÇÃO

- 60 fotos recebidas por WhatsApp (WA0038–WA0097) foram vistas uma a uma e
  catalogadas em `CATALOGO-FOTOS.md` (+ página visual `catalogo-fotos.html`).
- Fotos aplicadas: `img/prato-<código>.jpg` (ex.: `prato-06.jpg`, `prato-N1.jpg`),
  corte 4:3 (900×675) — mesmo aspect-ratio dos cards (`.im`/`.cim` usam
  `object-fit: cover`). Fotos antigas `p-01..p-14.jpg` e `hero-*.jpg` foram mantidas.
- 26 pratos ganharam foto nova real (17 com confiança ALTA, 9 com MÉDIA).
- Selo `.att` (lima `#E2DB56`, texto verde-escuro): aparece sobre o card de todo
  prato cuja foto é incerta ou inexistente — 27 cards. Texto exato:
  "ATENÇÃO — confirmar foto/prato com a Lise". Remover o selo é só tirar o
  código do prato do objeto `ATENCAO` em `index.html` e `cardapio.html`.
- WhatsApp da Lise preenchido nas 3 páginas públicas: `WHATS='554898591226'`.
