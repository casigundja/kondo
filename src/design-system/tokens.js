/**
 * KONDO Design System — Source of Truth (v1.0)
 * Gestão Inteligente de Comunidades (Multi-Empresa & Multi-Condomínio • Angola)
 */

export const KONDO_BRAND = {
  name: 'KONDO',
  tagline: 'GESTÃO INTELIGENTE DE COMUNIDADES',
  domain: 'kondo.co.ao',
  email: 'ola@kondo.co.ao',
  locale: 'pt-AO',
  currency: 'AOA',
  currencySymbol: 'Kz',
  phonePrefix: '+244',
  typography: {
    family: 'Manrope',
    weights: [400, 500, 600, 700, 800],
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap',
  },
};

export const KONDO_COLORS = {
  navy: {
    950: '#0D1F38',
    900: '#142B4A', // Official Navy — Confiança
    800: '#1C3D68',
    700: '#274F80',
    100: '#D7E6F3',
    50: '#EBF3F9',
  },
  teal: {
    700: '#116266',
    600: '#167C80', // Official Teal — Inovação
    400: '#259B9F',
    100: '#CBE7E8',
    50: '#E8F4F4',
  },
  mint: {
    600: '#339D8C',
    500: '#42B8A5', // Official Mint — Ações e destaques
    200: '#A8E2D8',
    100: '#D6F1EC',
    50: '#EDF9F6',
  },
  neutral: {
    white: '#FFFFFF',
    light: '#F4F7FA', // Official Light Canvas
    subtle: '#EAF0F6',
    border: '#DCE5EE',
    borderStrong: '#C1CFD9',
    textMuted: '#7789A3',
    textSecondary: '#536379',
    textBody: '#323B49',
    textPrimary: '#142B4A',
  },
  semantic: {
    success: '#1B993B',
    successBg: '#ECFDF5',
    warning: '#D97706',
    warningBg: '#FEF3C7',
    danger: '#B42318',
    dangerBg: '#FEE2E2',
    info: '#167C80',
    infoBg: '#E8F4F4',
  },
};

export const KONDO_PRODUCTS = [
  {
    id: 'admin',
    name: 'KONDO Admin',
    role: 'Administração central',
    audience: 'Administradoras multi-condomínio',
    accent: '#142B4A',
    accentSoft: '#D7E6F3',
    summary: 'Painel multiempresa para gerir carteiras de condomínios, permissões, faturação e indicadores em tempo real.',
  },
  {
    id: 'sindico',
    name: 'KONDO Síndico',
    role: 'Gestão dos condomínios',
    audience: 'Síndicos, comissão de moradores e equipa local',
    accent: '#167C80',
    accentSoft: '#CBE7E8',
    summary: 'Portal operacional para portaria, manutenções preventivas, ocorrências, assembleias e prestação de contas.',
  },
  {
    id: 'morador',
    name: 'KONDO Morador',
    role: 'Aplicativo dos residentes',
    audience: 'Proprietários e inquilinos',
    accent: '#42B8A5',
    accentSoft: '#D6F1EC',
    summary: 'App intuitivo para quotas em Kwanzas, reservas de áreas comuns, avisos, encomendas e autorização de visitas.',
  },
  {
    id: 'pay',
    name: 'KONDO Pay',
    role: 'Pagamentos e finanças',
    audience: 'Tesouraria e cobrança automatizada',
    accent: '#167C80',
    accentSoft: '#E8F4F4',
    summary: 'Emissão e reconciliação automática via Multicaixa Express, referências bancárias e balancete em Kwanzas (Kz).',
  },
  {
    id: 'access',
    name: 'KONDO Access',
    role: 'Controle de acessos',
    audience: 'Portaria inteligente e segurança perimetral',
    accent: '#142B4A',
    accentSoft: '#EBF3F9',
    summary: 'Biometria facial com prova de vida, validação de BI, QR Code temporário e integração com cancelas/torniquetes.',
  },
  {
    id: 'services',
    name: 'KONDO Services',
    role: 'Serviços e fornecedores',
    audience: 'Marketplace e manutenção predial',
    accent: '#42B8A5',
    accentSoft: '#EDF9F6',
    summary: 'Rede de prestadores verificados em Angola, gestão de contratos de geradores/elevadores e conveniências no app.',
  },
];

export const KONDO_TENANCY_ROLES = [
  'SUPER_ADMIN',       // Plataforma KONDO
  'TENANT_ADMIN',      // Administradora (Multiempresa)
  'CONDO_MANAGER',     // Síndico / Gestor de Condomínio
  'STAFF_CONCIERGE',   // Portaria / Zelador / Manutenção
  'RESIDENT_OWNER',    // Morador Proprietário
  'RESIDENT_TENANT',   // Morador Inquilino
  'SERVICE_PROVIDER',  // Fornecedor / Parceiro KONDO Services
];
