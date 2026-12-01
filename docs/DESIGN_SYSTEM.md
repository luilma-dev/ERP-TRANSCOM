# Sistema de design do ERP TRANSCOM

Versão 0.3 | Preset oficial shadcn/ui `b1aKNFNmC` (`style: "base-luma"`, `baseColor: "mist"`, tema claro)

## Direção visual

Interface em **tema claro** baseada no preset `b1aKNFNmC` (`base-luma`) do shadcn/ui, usando Tailwind CSS 4, `tw-animate-css`, `shadcn/tailwind.css`, `@base-ui/react`, `Inter Variable` e ícones Phosphor (`@phosphor-icons/react`). O estilo `base-luma` destaca cartões bem arredondados (`rounded-4xl`) com sombra suave (`shadow-md`) e anel sutil (`ring-foreground/5`), botões em cápsula (`rounded-4xl`) e campos de entrada suaves (`rounded-3xl`, `bg-input/50` sem borda fixa até o foco).

## Tokens (`apps/web/src/app/globals.css`)

| Papel                      | Variável CSS           | Valor (`oklch`)              |
| -------------------------- | ---------------------- | ---------------------------- |
| Fundo principal            | `--background`         | `oklch(1 0 0)`               |
| Texto principal            | `--foreground`         | `oklch(0.148 0.004 228.8)`   |
| Cartões                    | `--card`               | `oklch(1 0 0)`               |
| Texto em cartões           | `--card-foreground`    | `oklch(0.148 0.004 228.8)`   |
| Menus flutuantes           | `--popover`            | `oklch(1 0 0)`               |
| Ação principal e foco      | `--primary`            | `oklch(0.488 0.243 264.376)` |
| Texto sobre ação principal | `--primary-foreground` | `oklch(0.97 0.014 254.604)`  |
| Ação secundária            | `--secondary`          | `oklch(0.967 0.001 286.375)` |
| Superfície neutra          | `--muted`              | `oklch(0.963 0.002 197.1)`   |
| Texto secundário           | `--muted-foreground`   | `oklch(0.56 0.021 213.5)`    |
| Realce / hover             | `--accent`             | `oklch(0.963 0.002 197.1)`   |
| Erro / ação destrutiva     | `--destructive`        | `oklch(0.577 0.245 27.325)`  |
| Bordas e entradas          | `--border`, `--input`  | `oklch(0.925 0.005 214.3)`   |
| Anel de foco               | `--ring`               | `oklch(0.723 0.014 214.4)`   |
| Barra lateral / apoio      | `--sidebar`            | `oklch(0.987 0.002 197.1)`   |
| Borda lateral              | `--sidebar-border`     | `oklch(0.925 0.005 214.3)`   |
| Raio base                  | `--radius`             | `0.875rem`                   |

Estados semânticos complementares para finanças e validações (`--success`, `--success-soft`, `--warning`, `--warning-soft`, `--destructive-soft`) seguem a mesma escala `oklch`.

## Componentes e padrões

- **Primitivos shadcn/ui (`apps/web/src/components/ui`):** `Button` (com cursor pointer e variantes `default`, `secondary`, `outline`, `ghost`, `destructive`), `Card` (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`), `Input`, `Label` e `Badge`.
- **Tela de entrada (`/entrar`):** coluna lateral institucional clara (`--sidebar` com divisória `--sidebar-border`) no desktop e formulário centralizado com `Card`, `Label`, `Input` e alternância de visibilidade da senha.
- **Acessibilidade e ergonomia:** alvos clicáveis com altura mínima confortável (`44 px`), foco visível com anel `--ring`, respeito a `prefers-reduced-motion` e números tabulares (`tabular-nums`) em valores financeiros futuros.

## Aplicação futura ao financeiro

As telas previstas em [wireframes do financeiro](PROTOTIPOS.md) utilizarão os mesmos primitivos (`Card`, `Button`, `Input`, `Label`, `Badge`) e os tokens `--sidebar*` e `--chart-1..5`, com datas em `dd/mm/aaaa` e valores monetários em BRL alinhados à direita.
