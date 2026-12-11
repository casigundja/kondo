---
trigger: always_on
---

# KONDO — Regras Oficiais de Marca, Design System e Arquitetura

Toda nova tela, componente, API, dashboard ou aplicativo construído neste repositório pertence à plataforma **KONDO — Gestão Inteligente de Comunidades** e DEVE obedecer estritamente aos padrões abaixo:

1. **Identidade & Paleta Oficial (nunca usar cores fora da família sem justificativa semântica):**
   - **Navy (`#142B4A`)**: Confiança, navegação principal, cabeçalhos fortes, sidebar do Admin e títulos principais.
   - **Teal (`#167C80`)**: Inovação, links ativos, gráficos, botões primários com texto branco e destaques sobre fundo claro.
   - **Mint (`#42B8A5`)**: Ações de destaque, badges, pílulas com texto Navy (`#142B4A`), indicadores ativos e anel de foco.
   - **Light (`#F4F7FA`)**: Fundo padrão de dashboards, secções alternadas e áreas de trabalho.
   - **White (`#FFFFFF`)**: Cartões, modais, inputs e superfícies elevadas.
   - Sempre importar e consumir os tokens de `src/design-system/tokens.css` e `src/design-system/tokens.js`.

2. **Tipografia Única:**
   - **Manrope** (pesos `400`, `500`, `600`, `700`, `800`) para títulos, interface e dados tabulares (`font-variant-numeric: tabular-nums` em valores financeiros `Kz`).

3. **Logotipo Oficial:**
   - Usar exclusivamente os vetores em `public/brand/` (`kondo-symbol.svg`, `kondo-logo-light.svg`, `kondo-logo-dark.svg`, `kondo-logo-stacked.svg`, `kondo-mono-dark.svg`, `kondo-mono-light.svg`) ou o componente React `<BrandWordmark />` / `<KondoSymbol />`.

4. **Família de 6 Produtos:**
   - `KONDO Admin` (Administração central)
   - `KONDO Síndico` (Gestão dos condomínios)
   - `KONDO Morador` (Aplicativo dos residentes)
   - `KONDO Pay` (Pagamentos e finanças — Kwanzas `Kz` & Multicaixa Express)
   - `KONDO Access` (Controle de acessos — biometria facial & validação de BI)
   - `KONDO Services` (Serviços e fornecedores em Angola)

5. **Arquitetura Multiempresa e Multi-Condomínio (Obrigatório desde o dia 1):**
   - Todo modelo de dados, rota e estado de painel deve ser isolado por `organization_id` (Administradora / Tenant) e `condominium_id` (Condomínio), com RBAC baseado em `KONDO_TENANCY_ROLES`.
   - Localização padrão para Angola (`pt-AO`, moeda `Kz` / `AOA`, telefone `+244 9XX XXX XXX`, documentos `BI` e `NIF`).

6. **Padrão Oficial de Cards KPI, Badges e Paginação no Painel:**
   - Todos os cards de indicadores/resumo em dashboards e módulos devem usar exclusivamente o componente `<KpiCard />` (`src/admin/components/KpiCard.jsx`, altura compacta `~76px`, `padding: 8px 14px`, `border-radius: 12px`, topo com título `11.5px` + ícone `22×22px` em tom semântico, valor tabular `19px` bold, e rodapé `11px` com badge/ação inline).
   - Todos os badges/etiquetas de estado e prioridade (`.ka-badge`) em todo o painel devem exibir **apenas texto limpo em negrito na cor semântica** (`#0E8A5F` ok, `#B45309` warn, `#B42318` err, `#167C80` teal, `#142B4A` navy, `#0F766E` / `#42B8A5` mint), sem caixa/pílula de fundo nem ícone interno.
   - Todas as tabelas de listagem do painel devem usar `<Pagination />` (`src/admin/components/Pagination.jsx`) + `usePagination` (`src/admin/hooks/usePagination.js`).
