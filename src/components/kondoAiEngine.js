/**
 * KONDO AI — Motor de Conversação Livre ao Vivo (sem menus ou SMS pré-estabelecidos)
 * 1. Chama o endpoint seguro do servidor (/api/kondo-ai) usando Gemini 2.5 Flash ou OpenAI GPT-4o-mini.
 * 2. Se nenhuma chave de API estiver configurada ainda, mantém diálogo livre multi-turno contextual
 *    respeitando estritamente o isolamento de privacidade por perfil autenticado (RBAC).
 */

import { resolveEffectiveInvoiceStatus } from '../admin/rbac/permissions.js';

const ADMIN_STORAGE_KEY = 'kondo_admin_state_v2';

/**
 * Função pura e testável que gera apenas o snapshot autorizado para o perfil autenticado.
 * - Visitante não autenticado ou fora de /admin => null (ZERO vazamento financeiro!)
 * - TENANT_ADMIN / CONDO_MANAGER => resumo do condomínio ativo
 * - RESIDENT_OWNER => apenas saldo/passes da própria fracção
 * - STAFF_CONCIERGE => apenas portaria/ocorrências (sem dados financeiros)
 */
export function computeLiveCondoSnapshot(st, route = 'site') {
  if (!st || route !== 'admin' || !st.sessionUser) return null;

  const role = st.sessionUser.role || st.activeRole;
  const org = st.organizations?.find((o) => o.id === st.activeOrgId) || st.organizations?.[0];
  const condo = st.condominiums?.find((c) => c.id === st.activeCondoId) || st.condominiums?.[0];
  if (!org || !condo) return null;

  const scopedResidents = (st.residents || []).filter(
    (r) => r.organization_id === org.id && r.condominium_id === condo.id
  );
  const scopedInvoices = (st.invoices || []).filter(
    (i) => i.organization_id === org.id && i.condominium_id === condo.id
  );
  const scopedAccessLogs = (st.accessLogs || []).filter(
    (a) => a.organization_id === org.id && a.condominium_id === condo.id
  );
  const scopedTickets = (st.tickets || []).filter(
    (t) => t.organization_id === org.id && t.condominium_id === condo.id
  );

  // Perfil Morador: estritamente isolado à própria fracção
  if (role === 'RESIDENT_OWNER') {
    const res =
      scopedResidents.find((r) => r.id === (st.sessionUser.resident_id || st.activeResidentId)) ||
      scopedResidents[0];
    if (!res) return null;

    const myInvoices = scopedInvoices.filter(
      (i) => i.unit === res.unit || i.residentName === res.name
    );
    const myUnpaid = myInvoices.filter((i) => i.status !== 'Pago' && i.status !== 'Cancelado');
    const myOpenKz = myUnpaid.reduce((acc, i) => acc + (Number(i.amountKz) || 0), 0);
    const myActivePasses = scopedAccessLogs.filter(
      (a) => (a.unit === res.unit || a.authorizedBy === res.name) && a.status !== 'Saída registada'
    ).length;

    return {
      scope: 'resident',
      condoName: condo.name,
      unit: res.unit,
      residentName: res.name,
      entity: condo.multicaixaEntity,
      myOpenKz,
      myUnpaidCount: myUnpaid.length,
      myActivePasses,
    };
  }

  const insideNow = scopedAccessLogs.filter((a) => a.status === 'No condomínio').length;
  const openTickets = scopedTickets.filter((t) => t.status !== 'Concluída').length;

  // Perfil Portaria: apenas indicadores de portaria/manutenção (zero dados financeiros)
  if (role === 'STAFF_CONCIERGE') {
    return {
      scope: 'concierge',
      condoName: condo.name,
      insideNow,
      openTickets,
    };
  }

  // Perfis Gestão (KONDO Admin / KONDO Síndico)
  const activeInv = scopedInvoices.filter((i) => i.status !== 'Cancelado');
  const paidKz = activeInv
    .filter((i) => i.status === 'Pago')
    .reduce((acc, i) => acc + (Number(i.amountKz) || 0), 0);
  const overdueList = activeInv.filter((i) => resolveEffectiveInvoiceStatus(i) === 'Em atraso');
  const overdueKz = overdueList.reduce((acc, i) => acc + (Number(i.amountKz) || 0), 0);

  return {
    scope: 'management',
    orgName: org.name,
    condoName: condo.name,
    location: condo.location,
    entity: condo.multicaixaEntity,
    monthlyFeeKz: condo.monthlyFeeKz,
    occupiedUnits: condo.occupiedUnits,
    totalUnits: condo.totalUnits,
    residentsCount: scopedResidents.length,
    paidKz,
    overdueKz,
    overdueCount: overdueList.length,
    insideNow,
    openTickets,
    syndicName: condo.syndicName,
  };
}

export function readLiveCondoSnapshot(route = 'site') {
  try {
    if (typeof window !== 'undefined' && window.__KONDO_LIVE_STATE__) {
      return computeLiveCondoSnapshot(window.__KONDO_LIVE_STATE__, route);
    }
    const raw = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return null;
    const st = JSON.parse(raw);
    return computeLiveCondoSnapshot(st, route);
  } catch {
    return null;
  }
}

const fmtKz = (n) => `${Math.round(Number(n || 0)).toLocaleString('pt-PT')} Kz`;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const NAME_RE = /(?:chamo-me|meu nome e|sou o|sou a|me chamo)\s+([a-zà-ú]{2,}(?:\s+[a-zà-ú]{2,})?)/i;

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extractVisitorMemory(history, currentText) {
  const allUser = [
    ...history.filter((m) => m.sender === 'user').map((m) => m.text),
    currentText,
  ];
  let email = null;
  let name = null;
  let role = null;

  for (const msg of allUser) {
    const em = msg.match(EMAIL_RE);
    if (em) email = em[0];
    const nm = msg.match(NAME_RE);
    if (nm) name = nm[1].trim();
    const low = norm(msg);
    if (low.includes('administradora')) role = 'administradora';
    else if (low.includes('sindico') || low.includes('gestor')) role = 'síndico';
    else if (low.includes('morador') || low.includes('residente') || low.includes('inquilino')) role = 'morador';
  }
  return { email, name, role, turns: allUser.length };
}

export function buildLiveConversationalFallback(userMessage, history, route, snapshot) {
  const raw = userMessage.trim();
  const q = norm(raw);
  const mem = extractVisitorMemory(history, raw);
  const greetName = mem.name ? `, ${mem.name.split(' ')[0]}` : '';

  // 1. Visitor sent an email
  if (EMAIL_RE.test(raw)) {
    const foundEmail = raw.match(EMAIL_RE)[0];
    return {
      text: `Obrigado${greetName}! Registei o e-mail ${foundEmail} nesta conversa. Procura usar a KONDO para gerir uma administradora multi-condomínio, um condomínio específico como síndico ou aceder como morador?`,
      detectedEmail: foundEmail,
      provider: 'local',
    };
  }

  // 2. Visitor introduced themselves
  if (NAME_RE.test(raw) && raw.split(/\s+/).length <= 8) {
    return {
      text: `É um prazer falar consigo${greetName}! Em que posso ajudar hoje na plataforma KONDO? Pode perguntar sobre finanças em Kwanzas, portaria biométrica, painel multi-condomínio ou qualquer rotina do seu condomínio.`,
      provider: 'local',
    };
  }

  // 3. Greeting
  if (/^(ola|oi|bom dia|boa tarde|boa noite|boas|hey|hello|ola tudo bem|tudo bem)\b/.test(q) && q.length < 36) {
    if (mem.turns > 1) {
      return {
        text: `Estou por aqui${greetName}! Pode continuar — o que gostaria de ver ou resolver agora?`,
        provider: 'local',
      };
    }
    if (route === 'admin' && snapshot?.scope === 'resident') {
      return {
        text: `Olá, ${snapshot.residentName.split(' ')[0]}! Estou ligada à sua fracção (${snapshot.unit} — ${snapshot.condoName}). Posso ajudar com as suas quotas Multicaixa, Passes QR para visitas ou reservas.`,
        provider: 'local',
      };
    }
    if (route === 'admin' && snapshot?.scope === 'concierge') {
      return {
        text: `Olá! Estou ligada à portaria de ${snapshot.condoName}. Posso ajudar com o movimento atual da guarita, Passes QR ou ocorrências.`,
        provider: 'local',
      };
    }
    return {
      text:
        route === 'admin' && snapshot?.scope === 'management'
          ? `Olá${greetName}! Estou a acompanhar consigo o painel de ${snapshot.condoName}. Pode perguntar qualquer detalhe financeiro, de portaria ou operacional.`
          : `Olá${greetName}! Como posso ajudar hoje? Se já tem conta na KONDO, pode também indicar o seu e-mail de acesso ou contar o que precisa para o seu condomínio.`,
      provider: 'local',
    };
  }

  // 4. Thanks / Goodbye
  if (/(obrigad|valeu|ate logo|tchau|bom trabalho|perfeito|entendi|otimo)/.test(q) && q.length < 48) {
    return {
      text: `De nada${greetName}! Fico por aqui se surgir mais alguma dúvida sobre a KONDO. Bom trabalho!`,
      provider: 'local',
    };
  }

  // 5. Real-time scoped summary (strictly RBAC-safe!)
  if (/(resumo|relatorio|quanto|receita|arrecad|inadimpl|atraso|ocupacao|fraccoes|status|situacao|hoje)/.test(q) && snapshot) {
    if (snapshot.scope === 'resident') {
      return {
        text: `Na sua fracção (${snapshot.unit} • ${snapshot.condoName}), tem ${fmtKz(snapshot.myOpenKz)} em aberto (${snapshot.myUnpaidCount} quota${snapshot.myUnpaidCount === 1 ? '' : 's'}) e ${snapshot.myActivePasses} Passe(s) QR ativo(s). Quer ajuda para pagar via Multicaixa ou emitir um convite QR?`,
        provider: 'local',
      };
    }
    if (snapshot.scope === 'concierge') {
      return {
        text: `Na guarita de ${snapshot.condoName}, há agora ${snapshot.insideNow} pessoa(s) registada(s) no condomínio e ${snapshot.openTickets} ocorrência(s) operacional(is) aberta(s).`,
        provider: 'local',
      };
    }
    if (snapshot.scope === 'management') {
      return {
        text: `Olhando agora para ${snapshot.condoName} (${snapshot.orgName}): já foram recebidos ${fmtKz(snapshot.paidKz)} via KONDO Pay, restam ${fmtKz(snapshot.overdueKz)} em atraso (${snapshot.overdueCount} quota${snapshot.overdueCount === 1 ? '' : 's'}), a ocupação está em ${snapshot.occupiedUnits}/${snapshot.totalUnits} fracções e há ${snapshot.insideNow} pessoas registadas no local com ${snapshot.openTickets} manutenções abertas. Quer aprofundar alguma destas áreas?`,
        provider: 'local',
      };
    }
  }

  // 6. Payments / Multicaixa / Kwanzas / Quotas
  if (/(pay|multicaixa|quota|pagar|pagamento|boleto|referencia|kwanz|kz|financ|cobranca|fatura|lote)/.test(q)) {
    const extra =
      snapshot?.scope === 'management'
        ? ` No condomínio ${snapshot.condoName}, a Entidade Multicaixa ativa é ${snapshot.entity} com quota base de ${fmtKz(snapshot.monthlyFeeKz)}.`
        : snapshot?.scope === 'resident'
        ? ` Na sua fracção (${snapshot.unit}), a Entidade Multicaixa é ${snapshot.entity} e o saldo atual por pagar é ${fmtKz(snapshot.myOpenKz)}.`
        : '';
    return {
      text: `No KONDO Pay, a emissão de quotas em Kwanzas (Kz) gera automaticamente Entidade e Referência Multicaixa Express e reconcilia o pagamento assim que o morador liquida pela app ou banco.${extra} Quer saber mais sobre como funciona?`,
      action: route === 'site' ? { type: 'open_admin', label: 'Entrar na KONDO' } : null,
      provider: 'local',
    };
  }

  // 7. Access / Gate / QR / Biometrics / BI / Visitors
  if (/(access|portaria|qr|biometr|facial|visitante|acesso|guarita|cancela|seguranca|entrega|prestador)/.test(q)) {
    return {
      text: `O KONDO Access liga a portaria diretamente à app do morador: visitantes e prestadores recebem um Passe QR temporário validado na guarita, e os moradores contam com validação do Bilhete de Identidade (BI) e reconhecimento facial compatível com Hikvision, Dahua, Intelbras e Control iD — continuando ativo mesmo se a internet oscilar. Já utiliza algum equipamento de controlo de acesso no condomínio?`,
      action: route === 'site' ? { type: 'open_admin', label: 'Entrar na KONDO' } : null,
      provider: 'local',
    };
  }

  // 8. Multi-company / Admin / Dashboard / Portfolio
  if (/(admin|painel|multiempresa|multi|administradora|condominio|carteira|sistema|testar|demonstracao|demo)/.test(q)) {
    return {
      text: `A KONDO opera em modelo multiempresa e multi-condomínio: cada administradora gere toda a sua carteira num só painel, com isolamento completo de dados, NIFs, equipas e módulos ativáveis individualmente por condomínio. Quantos condomínios ou fracções gere atualmente?`,
      action: route === 'site' ? { type: 'open_admin', label: 'Aceder à KONDO' } : null,
      provider: 'local',
    };
  }

  // 9. Reservations / Maintenance / Syndic / Rules
  if (/(reserva|salao|festa|churras|piscina|manutencao|gerador|elevador|sindico|comunicado|assembleia|regimento|regra)/.test(q)) {
    return {
      text: `Pelo KONDO Síndico integrado ao KONDO Morador, todas as reservas de áreas comuns seguem as regras do regulamento interno (com taxa automática em Kz quando aplicável), as manutenções preventivas de geradores e elevadores são acompanhadas por estado e os comunicados chegam por notificação e WhatsApp com taxa de leitura. Alguma destas rotinas é a maior dor hoje no seu condomínio?`,
      provider: 'local',
    };
  }

  // 10. Services / Providers
  if (/(servic|fornecedor|tecnico|marketplace|parceiro|limpeza|fibra)/.test(q)) {
    return {
      text: `O KONDO Services reúne fornecedores homologados em Angola (geradores, AVAC, biometria, limpeza, hidráulica e fibra) para abrir ordens de serviço diretamente para o condomínio ou oferecer conveniências na app do morador. Procura registar parceiros próprios ou usar a rede verificada?`,
      provider: 'local',
    };
  }

  // 11. Pricing / Plans / Contact / Login
  if (/(preco|plano|valor|custo|mensalidade|contratar|falar|especialista|whatsapp|telefone|login|palavra-passe|entrar|aceder)/.test(q)) {
    return {
      text:
        route === 'login'
          ? `Para entrar na KONDO, basta digitar o seu e-mail ou telemóvel (+244) e a sua palavra-passe no formulário ao lado — a plataforma identifica automaticamente o seu perfil e permissões. Se ainda não tiver acesso ou esqueceu a palavra-passe, contacte o Síndico ou a Administradora do seu condomínio.`
          : `Os planos da KONDO são dimensionados em Kwanzas (Kz) de acordo com o número de fracções e módulos ativos, sem custos escondidos. Se deixar o seu e-mail ou número (+244) aqui mesmo, já direciono para um especialista em Luanda — ou pode entrar agora na plataforma.`,
      action: route === 'site' ? { type: 'open_admin', label: 'Entrar na KONDO' } : null,
      provider: 'local',
    };
  }

  // 12. Natural open-ended continuation
  const followUp =
    mem.role === 'administradora'
      ? 'Como atua numa administradora, posso detalhar a gestão multi-condomínio, a cobrança em lote via Multicaixa ou os relatórios por carteira — o que prefere ver primeiro?'
      : mem.role === 'síndico'
      ? 'Para a sua rotina como síndico, posso ajudar com controlo de portaria, manutenções de geradores/elevadores, reservas ou transparência financeira. O que precisa de resolver agora?'
      : 'Para responder com precisão ao que precisa, conte-me um pouco mais: trata-se de gestão administrativa, pagamentos em Kwanzas, portaria ou aplicação do morador?';

  return {
    text: `Certo${greetName}, entendi o ponto sobre "${raw}". ${followUp}`,
    provider: 'local',
  };
}

export async function sendLiveMessageToKondoAi(userMessage, history, route) {
  const snapshot = readLiveCondoSnapshot(route);

  const wireMessages = [
    ...history.map((m) => ({ sender: m.sender, text: m.text })),
    { sender: 'user', text: userMessage },
  ];

  // 1. Call backend endpoint (/api/kondo-ai) for live Gemini / OpenAI LLM
  try {
    const apiBase = String(
      (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || ''
    ).replace(/\/+$/, '');
    const res = await fetch(`${apiBase}/api/kondo-ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: wireMessages,
        context: { route, snapshot },
      }),
    });

    if (res.status === 429) {
      const data = await res.json().catch(() => ({}));
      return {
        text: data?.error || 'Enviou demasiadas mensagens em pouco tempo. Aguarde alguns segundos e tente novamente.',
        provider: 'local',
        action: null,
      };
    }

    if (res.ok) {
      const data = await res.json();
      if (data && data.reply) {
        const emailMatch = userMessage.match(EMAIL_RE);
        return {
          text: data.reply,
          provider: data.provider || 'gemini',
          detectedEmail: emailMatch ? emailMatch[0] : null,
          action: null,
        };
      }
    }
  } catch {
    // Graceful fallback if static host without /api/kondo-ai middleware
  }

  // 2. Conversational live fallback (multi-turn contextual, zero canned buttons)
  return buildLiveConversationalFallback(userMessage, history, route, snapshot);
}
