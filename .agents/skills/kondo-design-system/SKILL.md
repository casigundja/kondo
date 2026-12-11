---
name: kondo-design-system
description: >-
  Guia oficial do Design System KONDO (Gestão Inteligente de Comunidades) para construir
  qualquer tela do ecossistema: Site Institucional, KONDO Admin, KONDO Síndico, KONDO Morador,
  KONDO Pay, KONDO Access e KONDO Services. Ativar sempre que criar ou editar UI, componentes,
  dashboards, telas mobile ou fluxos multi-condomínio neste projeto.
---

# KONDO Design System Skill (v1.0)

## 1. Tokens Oficiais
Importe `src/design-system/tokens.css` (CSS vars `--kondo-*`) e `src/design-system/tokens.js` (`KONDO_COLORS`, `KONDO_PRODUCTS`, `KONDO_BRAND`).

| Token | Hex | Uso Obrigatório | Contraste Mínimo |
| :--- | :--- | :--- | :--- |
| `--kondo-navy` | `#142B4A` | Sidebar, títulos, botões escuros, confiança | `#FFFFFF` (14.2:1 AAA) |
| `--kondo-teal` | `#167C80` | Ação primária c/ texto branco, links, gráficos | `#FFFFFF` (4.8:1 AA) |
| `--kondo-mint` | `#42B8A5` | Destaques, badges, pílulas, foco, CTA accent | `#142B4A` (6.1:1 AA+) |
| `--kondo-bg-canvas` | `#F4F7FA` | Fundo de dashboards, listas, telas internas | `#142B4A` (13.3:1 AAA) |
| `--kondo-bg-surface` | `#FFFFFF` | Cartões, tabelas, modais, inputs | `#323B49` (11.2:1 AAA) |

**Regra de Contraste Crítica:** NUNCA colocar texto branco puro sobre `#42B8A5` (Mint) em corpo pequeno; use `#142B4A` (Navy) sobre `#42B8A5`, ou `#FFFFFF` sobre `#167C80` (Teal) / `#142B4A` (Navy).

## 2. Tipografia — Manrope
- Fonte única: `"Manrope", system-ui, sans-serif`.
- Títulos de página (H1 Dashboard): `24px–32px`, `font-weight: 700–800`, `letter-spacing: -0.02em`, cor `#142B4A`.
- KPIs e valores financeiros (`Kz`): `font-variant-numeric: tabular-nums; font-weight: 700–800;`.
- Labels de tabela / micro-texto: `12px`, `font-weight: 600`, uppercase com `letter-spacing: 0.06em`, cor `#536379`.

## 3. Padrões de Layout SaaS Multi-Condomínio
- **KONDO Admin / KONDO Síndico (Web Desktop):**
  - Sidebar fixa esquerda (`264px`, fundo `#142B4A`) com **Seletor de Administradora + Condomínio** (context switcher multi-tenant) no topo.
  - Topbar (`64px`, `#FFFFFF`, borda inferior `1px solid #DCE5EE`) com busca global, notificações e perfil.
  - Área de conteúdo sobre `#F4F7FA` com cards `#FFFFFF`, `border-radius: 16px`, `border: 1px solid #DCE5EE`, sombra `--kondo-shadow-xs`.
- **KONDO Morador (Mobile-First):**
  - Header compacto `#142B4A` exibindo condomínio + unidade/bloco.
  - Cards de ação rápida (Quota Multicaixa, QR Visitante, Reservas, Encomendas) com bordas `16px` sobre `#F4F7FA`.
  - Bottom tab bar fixa (`#FFFFFF`, ícone ativo `#167C80`, indicador `#42B8A5`).

## 4. Padrões Angola (Localização Nativa)
- Moeda: `Kz` (`145.000 Kz` ou `Kz 145.000,00`), sempre com `tabular-nums`.
- Pagamentos: Referência **Multicaixa Express** (Entidade + Referência + Montante).
- Identidade: **BI** (Bilhete de Identidade) e **NIF** (Número de Identificação Fiscal).
- Contacto: `+244 9XX XXX XXX`.

## 5. Padrão Oficial de Card KPI Compacto (`<KpiCard />`)
- **Componente obrigatório:** `src/admin/components/KpiCard.jsx` (classes `.ka-kpi`, `.ka-kpi-grid` / `.ka-kpi-grid-3` em `src/admin/styles/admin.css`).
- **Dimensões aprovadas (`~76px` de altura):** `padding: 8px 14px`, `border-radius: 12px`, `gap: 2px`, fundo `#FFFFFF`, borda `1px solid var(--kondo-border)`.
- **Anatomia em 3 linhas:**
  1. **Topo (`.ka-kpi-top`):** rótulo `11.5px` bold à esquerda + quadrado de ícone `22×22px` (`border-radius: 6px`, ícone `13px`) à direita nos tons oficiais (`teal`, `navy`, `mint`, `danger`, `warn`, `ok`).
  2. **Valor (`.ka-kpi-val`):** número principal `19px` extra-bold (`tabular-nums`, `line-height: 1.1`), Navy `#142B4A` por padrão.
  3. **Rodapé (`.ka-kpi-meta`):** legenda `11px` discreta + badge de texto colorido opcional e/ou ação inline em Teal (`Cobrar →`, `Gerir Passes →`).

## 6. Padrão Oficial de Badges / Estados (`.ka-badge`)
- **Estilo limpo (texto + cor apenas):** em todo o painel, `.ka-badge` usa `background: transparent`, `padding: 0`, `border-radius: 0`, sem ícones internos (`svg { display: none }`) e `font-weight: 700`.
- **Cores semânticas:** Verde `#0E8A5F` (`ok`), Âmbar `#B45309` (`warn`), Vermelho `#B42318` (`err`), Teal `#167C80` (`teal`), Navy `#142B4A` (`navy`), Mint escuro `#0F766E` em fundo claro (ou `#42B8A5` sobre fundo Navy escuro).
