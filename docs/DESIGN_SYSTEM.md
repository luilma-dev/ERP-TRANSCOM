# Design System — TRANSCOM ERP

Versão 3.0 | **shadcn `base-maia` (Preset `b1JUutdN0i`)** — Claro & Escuro (`neutral` + Azul Índigo `oklch(0.488 0.243 264.376)`)

---

## 1. Filosofia Visual

A interface segue o estilo **shadcn `base-maia`** (construído sobre `@base-ui/react` + Tailwind CSS v4) adaptado ao contexto operacional do ERP:

- **Base neutra limpa (`neutral`)**: fundo claro puro (`oklch(1 0 0)`) no modo claro e grafite profundo (`oklch(0.145 0 0)`) no modo escuro, com superfícies elevadas (`--card` / `--popover`) em branco puro no claro e `oklch(0.205 0 0)` no escuro.
- **Azul vibrante focado em intenção**: `--primary` (`oklch(0.488 0.243 264.376)` no claro / `oklch(0.424 0.199 265.638)` no escuro) concentrado em ações principais, seleções ativas, abas e cabeçalhos de destaque.
- **Tipografia com contraste editorial**: **Figtree Variable** para títulos e cabeçalhos (`--font-heading`) combinada com **Inter Variable** para corpo, tabelas, formulários e controles (`--font-sans`), sempre com `tabular-nums` para números e datas.
- **Geometria consistente (`--radius: 0.625rem`)**: bordas suaves de `10px` (`rounded-lg` / `rounded-xl`), contornos uniformes de `1px` sem traços inferiores pesados e foco com anel suave (`ring-ring/50`).

---

## 2. Sistema de Cores (Tokens OKLCH)

### 2.1 Superfícies, Tinta e Controles

| Token                  | Modo Claro                   | Modo Escuro                  | Uso                                               |
| ---------------------- | ---------------------------- | ---------------------------- | ------------------------------------------------- |
| `--background`         | `oklch(1 0 0)`               | `oklch(0.145 0 0)`           | Canvas base da aplicação                          |
| `--foreground`         | `oklch(0.145 0 0)`           | `oklch(0.985 0 0)`           | Títulos, valores principais e texto ativo         |
| `--card` / `--popover` | `oklch(1 0 0)`               | `oklch(0.205 0 0)`           | Cards, painéis, modais, menus e popovers          |
| `--primary`            | `oklch(0.488 0.243 264.376)` | `oklch(0.424 0.199 265.638)` | Ações primárias, seleção ativa e abas de destaque |
| `--primary-foreground` | `oklch(0.97 0.014 254.604)`  | `oklch(0.97 0.014 254.604)`  | Texto e ícones sobre `--primary`                  |
| `--secondary`          | `oklch(0.967 0.001 286.375)` | `oklch(0.274 0.006 286.033)` | Ações secundárias e superfícies de apoio          |
| `--muted`              | `oklch(0.97 0 0)`            | `oklch(0.269 0 0)`           | Fundos suaves, cabeçalhos secundários e hover     |
| `--muted-foreground`   | `oklch(0.556 0 0)`           | `oklch(0.708 0 0)`           | Rótulos, placeholders e metadados                 |
| `--destructive`        | `oklch(0.577 0.245 27.325)`  | `oklch(0.704 0.191 22.216)`  | Alertas críticos, vencidos e exclusões            |
| `--border`             | `oklch(0.922 0 0)`           | `oklch(1 0 0 / 10%)`         | Divisórias finas e contornos de cards             |
| `--input`              | `oklch(0.922 0 0)`           | `oklch(1 0 0 / 15%)`         | Borda uniforme `1px` de inputs e selects          |
| `--ring`               | `oklch(0.708 0 0)`           | `oklch(0.556 0 0)`           | Anel de foco acessível (`focus-visible`)          |

### 2.2 Sidebar (`--sidebar-*`)

| Token                  | Modo Claro                   | Modo Escuro                  |
| ---------------------- | ---------------------------- | ---------------------------- |
| `--sidebar`            | `oklch(0.985 0 0)`           | `oklch(0.205 0 0)`           |
| `--sidebar-foreground` | `oklch(0.145 0 0)`           | `oklch(0.985 0 0)`           |
| `--sidebar-primary`    | `oklch(0.546 0.245 262.881)` | `oklch(0.623 0.214 259.815)` |
| `--sidebar-accent`     | `oklch(0.97 0 0)`            | `oklch(0.269 0 0)`           |
| `--sidebar-border`     | `oklch(0.922 0 0)`           | `oklch(1 0 0 / 10%)`         |

### 2.3 Acentos Semânticos (Badges e Status)

| Classe / Semântica     | Fundo (Claro) | Texto (Claro) | Uso                                         |
| ---------------------- | ------------- | ------------- | ------------------------------------------- |
| `.status-pill-paid`    | `#E6F6EC`     | `#1E9E5A`     | Pago, quitado, regularizado                 |
| `.status-pill-info`    | `#E7F1FE`     | `#2B74E4`     | Em andamento, parcelado, próximo prazo      |
| `.status-pill-open`    | `#ECEBFF`     | `#5B5CE6`     | Prazo aberto                                |
| `.status-pill-neutral` | `#F0F0F2`     | `#3F3F46`     | Neutro, em aberto padrão                    |
| `.status-pill-danger`  | `#FEECEE`     | `#D92D20`     | Vencido, alerta crítico, contador `Atenção` |

---

## 3. Tipografia

- **Corpo e controles (`--font-sans`)**: **Inter Variable** (`@fontsource-variable/inter`).
- **Títulos e cabeçalhos (`--font-heading`)**: **Figtree Variable** (`@fontsource-variable/figtree`), aplicada automaticamente em `h1–h4` e `.cn-font-heading`.
- **Números**: `font-variant-numeric: tabular-nums` obrigatório em datas (`dd/mm/aaaa` e `dd/mm`), placas, valores monetários (`R$ 1.250,00`), IDs e contadores.

| Nível                    | Fonte              | Tamanho   | Peso      | Uso                                           |
| ------------------------ | ------------------ | --------- | --------- | --------------------------------------------- |
| **Título de página**     | `Figtree Variable` | `24px`    | `600`     | `Dashboard`, `Despesas`, `Licenciamento`      |
| **Título de detalhe**    | `Figtree Variable` | `24px`    | `600`     | Placa selecionada, data ativa e modais        |
| **Primary string / Row** | `Inter Variable`   | `14–16px` | `600–700` | Título de item de lista, placa e rótulo chave |
| **Corpo / Controles**    | `Inter Variable`   | `13–14px` | `400–500` | Botões, inputs, selects e células de tabela   |
| **Secondary string**     | `Inter Variable`   | `12–13px` | `400`     | Subtítulos, datas, regras e metadados         |
| **Micro / Rótulo**       | `Inter Variable`   | `11px`    | `500–600` | Chips compactos, badges e contadores          |

---

## 4. Componentes e Padrões de Interface

- **Inputs, Selects e Botões (`base-maia`)**: formato pílula característico `rounded-4xl` (`calc(var(--radius) * 2.6)` = `26px`), superfície `bg-input/30` em inputs/selects/outline, borda uniforme `1px solid var(--input)`, foco com `border-primary` + anel `ring-primary/18` e erro com `border-destructive`.
- **Botões e SplitButton**:
  - Primário (`variant="default"`): `bg-primary text-primary-foreground hover:bg-primary/85` em `rounded-4xl`.
  - Secundário / Outline / Ghost: `border-border bg-input/30 hover:bg-input/50` (`outline`) ou `hover:bg-muted` (`ghost`) com feedback tátil `active:scale-[0.985]`.
  - **Botões com seta**: divisória vertical de altura total (`w-px self-stretch`) separando o rótulo/conteúdo do compartimento da seta (`SplitButton`, `CustomSelect`, itens do calendário).
- **CommandBar, Abas e Cabeçalhos de Seção**:
  - Card principal em `rounded-2xl bg-card ring-1 ring-foreground/10`: CommandBar limpa (`bg-card` com controles `h-9 rounded-4xl`) acima da faixa de abas neutra (`bg-muted/35 border-b border-border`) com indicador inferior `h-0.5 bg-primary` (`luma-tab-indicator`) e contadores circulares semânticos (`bg-primary`, `bg-destructive/12`, `bg-muted`).
  - Cabeçalhos de subseção (`Cronograma de vencimentos`, `Vencimentos do dia`, `Prévia do lançamento`): superfície `bg-muted/35` com bloco de ícone `bg-primary/10 text-primary` e título em `Figtree Variable` (`font-heading`).
- **Listas e Seleção (Master-Detail & DataGrid)**:
  - Linhas selecionadas derivadas de `var(--primary)` (`.fluent-row-selected`), `--destructive` (`.fluent-row-selected-danger`) ou `#1E9E5A` (`.fluent-row-selected-paid`) via `color-mix`, com barrinha vertical `3px` (`w-0.75 rounded-full`) rente à borda esquerda (`left-0`).
- **Popovers, Menus e Modais (`Dialog`)**:
  - Superfície opaca (`bg-popover`), borda `1px solid var(--border)`, `rounded-xl`, sombra limpa (`luma-popover-shadow` / `shadow-xl`) e cabeçalho com bloco de ícone `bg-primary/10 text-primary` ou faixa `bg-primary`.
- **Skeleton e Animações**:
  - `<Skeleton />` com onda `wave` (`1.6s`) e suporte a `prefers-reduced-motion: reduce`.
  - Transições compostas suaves (`luma-panel-enter`, `luma-fade-enter`, `luma-row-enter`, `luma-expand-enter`, `luma-tab-indicator`, `luma-check-pop`), evitando animações sobrepostas em containers com `overflow-y-auto`.

---

## 5. Raios de Borda (`--radius: 0.625rem`)

| Token / Classe | Valor    | Uso                                                     |
| -------------- | -------- | ------------------------------------------------------- |
| `--radius-sm`  | `6px`    | Checkboxes e micro-badges                               |
| `--radius-lg`  | `10px`   | Blocos de ícone (`bg-primary/10`)                       |
| `--radius-xl`  | `14px`   | Itens da Sidebar                                        |
| `rounded-2xl`  | `18px`   | Cards principais, popovers, menus e modais (`Dialog`)   |
| `rounded-4xl`  | `26px`   | Botões, inputs, selects, controles segmentados e badges |
| `rounded-full` | `9999px` | Pílulas de status (`StatusChip`), contadores e avatares |

---

## 6. Iconografia e Convenções (PT-BR)

- **Biblioteca**: Phosphor Icons (`@phosphor-icons/react`), com traço limpo (`weight="regular"`, `"bold"` ou `"duotone"`).
- **Datas**: `dd/mm/aaaa` (ou `dd/mm` em listas compactas) sempre com `tabular-nums`.
- **Moeda**: `R$ 1.250,00`, alinhada à direita nas colunas numéricas com `tabular-nums`.
- **Placas**: formato Mercosul ou antigo em caixa alta (`AAA1A01`) com `tabular-nums`.
