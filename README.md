# KONDO — Gestão Inteligente de Comunidades

Plataforma SaaS multiempresa e multi-condomínio concebida para o mercado angolano (`pt-AO`, Kwanzas `Kz`, Multicaixa Express, validação de `BI` e `NIF`, contactos `+244`).

## Família de Produtos

| Produto | Responsabilidade |
| :--- | :--- |
| **KONDO Admin** | Administração central multiempresa e carteira multi-condomínio |
| **KONDO Síndico** | Gestão operacional do condomínio (manutenções, reservas, comunicados e prestação de contas) |
| **KONDO Morador** | Portal/aplicativo privado da fracção (quotas Multicaixa, Passes QR e reservas) |
| **KONDO Pay** | Cobranças em Kwanzas (`Kz`), referências Multicaixa Express e conciliação |
| **KONDO Access** | Controlo de acessos na portaria com biometria facial, validação de BI e Passes QR |
| **KONDO Services** | Rede de serviços e fornecedores verificados em Angola |

## Identidade Visual & Design System

- **Navy:** `#142B4A` — confiança, navegação principal e cabeçalhos
- **Teal:** `#167C80` — inovação, ações primárias e gráficos
- **Mint:** `#42B8A5` — destaques, badges, indicadores ativos e foco
- **Light:** `#F4F7FA` — fundo de dashboards e áreas de trabalho
- **White:** `#FFFFFF` — cartões, modais e superfícies elevadas
- **Tipografia:** `Manrope` (`400`, `500`, `600`, `700`, `800`) com `tabular-nums` em valores financeiros
- **Tokens:** `src/design-system/tokens.css` e `src/design-system/tokens.js`
- **Logotipos vetoriais:** `public/brand/`

## Rotas Principais

- `/` — Site institucional KONDO (desktop e responsivo) + chat flutuante **KONDO AI**
- `/admin` — Painel interativo multiempresa/multi-condomínio com separação real de perfis RBAC:
  - `KONDO Admin` (`TENANT_ADMIN`)
  - `KONDO Síndico` (`CONDO_MANAGER`)
  - `KONDO Morador` (`RESIDENT_OWNER`)
  - `Portaria / KONDO Access` (`STAFF_CONCIERGE`)

## Executar Localmente

```bash
npm install
npm run dev
```

### Ativar IA ao Vivo no Chat KONDO AI (Opcional)

1. Copie `.env.example` para `.env`.
2. Preencha `GEMINI_API_KEY` (Google AI Studio) ou `OPENAI_API_KEY`.
3. Reinicie `npm run dev` (o servidor Vite expõe `POST /api/kondo-ai` mantendo a chave apenas no servidor).

## Scripts

```bash
npm run dev      # Servidor de desenvolvimento Vite
npm run lint     # Verificação estática (oxlint)
npm run build    # Build de produção
npm run preview  # Pré-visualização do build
```
