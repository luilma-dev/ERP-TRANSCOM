# Verificação visual do painel TRANSCOM

Este registro descreve a revisão anterior, com barra lateral. A direção atual com abas flutuantes está no [sistema de design](docs/DESIGN_SYSTEM.md).

- Implementação renderizada em `http://127.0.0.1:3000/`, no estado operacional e em tema claro.
- Capturas locais em `%TEMP%/transcom-incremento1-tools/design-qa-transcom/`. Foram usadas larguras de 1365, 1199, 375 e 320 px, todas a 1×.
- `antes-depois.png` compara a primeira página com a revisão no mesmo viewport de 1199 × 1342 px. `desktop.png`, `mobile.png` e `compact.png` registram a revisão em cada formato.

## Comparação

A revisão adota uma barra azul-marinho de altura integral no desktop, cabeçalho aberto e cartões de cantos discretos. Os estados ficam na parte inferior de cada cartão e as rotas técnicas ocupam uma coluna própria. Mantive o fundo claro, a tipografia Inter Variable e os ícones Phosphor.

## Ajustes e verificação

- Na primeira captura da revisão, o menu ocupava duas linhas em 320 px. O ajuste recolhe os ícones nessa largura e mantém os rótulos em uma linha.
- A largura de rolagem permaneceu igual à do viewport nos quatro tamanhos. O atalho de verificações levou à seção correta em todos eles.
- O navegador automatizado verificou atualização de status por teclado, conexão com o PostgreSQL, acesso ao OpenAPI e o estado de indisponibilidade do banco. As capturas locais foram feitas sem erros de console.

final result: passed
