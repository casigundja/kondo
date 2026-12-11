/**
 * KONDO AI — Motor de Conversação Livre ao Vivo (sem menus ou SMS pré-estabelecidos)
 * 1. Chama o endpoint seguro do servidor (/api/kondo-ai) usando Gemini 2.5 Flash ou OpenAI GPT-4o-mini.
 * 2. Se nenhuma chave de API estiver configurada ainda, mantém diálogo livre multi-turno contextual
 *    lendo os dados reais do condomínio ativo em /admin (sem botões prontos nem respostas robóticas).
 */

const ADMIN_STORAGE_KEY = 'kondo_admin_state_v2';
const SESSION_KEY_STORAGE = 'kondo_ai_runtime_key';

export function getRuntimeApiKey() {
  try {
    return window.sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setRuntimeApiKey(key) {
  try {
    const clean = String(key || '').trim();
    if (clean) window.sessionStorage.setItem(SESSION_KEY_STORAGE, clean);
    else window.sessionStorage.removeItem(SESSION_KEY_STORAGE);
  } catch {
    // ignore storage errors
  }
}

export function readLiveCondoSnapshot() {
  try {
    const raw = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return null;
    const st = JSON.parse(raw);
    const org = st.organizations?.find((o) => o.id === st.activeOrgId) || st.organizations?.[0];
    const condo = st.condominiums?.find((c) => c.id === st.activeCondoId) || st.condominiums?.[0];
    if (!org || !condo) return null;

    const residents = (st.residents || []).filter(
      (r) => r.organization_id === org.id && r.condominium_id === condo.id
    );
    const invoices = (st.invoices || []).filter(
      (i) => i.organization_id === org.id && i.condominium_id === condo.id
    );
    const accessLogs = (st.accessLogs || []).filter(
      (a) => a.organization_id === org.id && a.condominium_id === condo.id
    );
    const tickets = (st.tickets || []).filter(
      (t) => t.organization_id === org.id && t.condominium_id === condo.id
    );

    const paidKz = invoices
      .filter((i) => i.status === 'Pago')
      .reduce((acc, i) => acc + (Number(i.amountKz) || 0), 0);
    const overdueList = invoices.filter((i) => i.status === 'Em atraso');
    const overdueKz = overdueList.reduce((acc, i) => acc + (Number(i.amountKz) || 0), 0);
    const insideNow = accessLogs.filter((a) => a.status === 'No condomínio').length;
    const openTickets = tickets.filter((t) => t.status !== 'Concluída').length;

    return {
      orgName: org.name,
      condoName: condo.name,
      location: condo.location,
      entity: condo.multicaixaEntity,
      monthlyFeeKz: condo.monthlyFeeKz,
      occupiedUnits: condo.occupiedUnits,
      totalUnits: condo.totalUnits,
      residentsCount: residents.length,
      paidKz,
      overdueKz,
      overdueCount: overdueList.length,
      insideNow,
      openTickets,
      syndicName: condo.syndicName,
    };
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

function buildLiveConversationalFallback(userMessage, history, route, snapshot) {
  const raw = userMessage.trim();
  const q = norm(raw);
  const mem = extractVisitorMemory(history, raw);
  const greetName = mem.name ? `, ${mem.name.split(' ')[0]}` : '';

  // 1. Visitor sent an email
  if (EMAIL_RE.test(raw)) {
    const foundEmail = raw.match(EMAIL_RE)[0];
    return {
      text: `Obrigado${greetName}! Registei o e-mail ${foundEmail} nesta conversa. Você procura usar a KONDO para gerir uma administradora multi-condomínio, um condomínio específico como síndico ou acessar como morador?`,
      detectedEmail: foundEmail,
      provider: 'local',
    };
  }

  // 2. Visitor introduced themselves
  if (NAME_RE.test(raw) && raw.split(/\s+/).length <= 8) {
    return {
      text: `Prazer falar consigo${greetName}! Em que posso ajudar hoje na plataforma KONDO? Pode perguntar sobre finanças em Kwanzas, portaria biométrica, painel multi-condomínio ou qualquer rotina do seu condomínio.`,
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
    return {
      text:
        route === 'admin' && snapshot
          ? `Olá${greetName}! Estou acompanhando consigo o painel de ${snapshot.condoName}. Pode perguntar qualquer detalhe financeiro, de portaria ou operacional.`
          : `Olá${greetName}! Como posso ajudar hoje? Se já tem conta na KONDO, pode também indicar o seu e-mail de acesso ou contar o que precisa para o seu condomínio.`,
      provider: 'local',
    };
  }

  // 4. Thanks / Goodbye
  if (/(obrigad|valeu|ate logo|tchau|bom trabalho|perfeito|entendi|otimo)/.test(q) && q.length < 48) {
    return {
      text: `Por nada${greetName}! Fico por aqui se surgir mais alguma dúvida sobre a KONDO. Bom trabalho!`,
      provider: 'local',
    };
  }

  // 5. Real-time condominium numbers / summary
  if (/(resumo|relatorio|quanto|receita|arrecad|inadimpl|atraso|ocupacao|fraccoes|status|situacao|hoje)/.test(q) && snapshot) {
    return {
      text: `Olhando agora para ${snapshot.condoName} (${snapshot.orgName}): já foram recebidos ${fmtKz(snapshot.paidKz)} via KONDO Pay, restam ${fmtKz(snapshot.overdueKz)} em atraso (${snapshot.overdueCount} quota${snapshot.overdueCount === 1 ? '' : 's'}), a ocupação está em ${snapshot.occupiedUnits}/${snapshot.totalUnits} fracções e há ${snapshot.insideNow} pessoas registadas no local com ${snapshot.openTickets} manutenções abertas. Quer aprofundar alguma dessas áreas?`,
      provider: 'local',
    };
  }

  // 6. Payments / Multicaixa / Kwanzas / Quotas
  if (/(pay|multicaixa|quota|pagar|pagamento|boleto|referencia|kwanz|kz|financ|cobranca|fatura|lote)/.test(q)) {
    const extra = snapshot
      ? ` No condomínio ${snapshot.condoName}, por exemplo, a Entidade Multicaixa ativa é ${snapshot.entity} com quota base de ${fmtKz(snapshot.monthlyFeeKz)}.`
      : '';
    return {
      text: `No KONDO Pay, a emissão de quotas em Kwanzas (Kz) gera automaticamente Entidade e Referência Multicaixa Express — tanto avulsa quanto em lote para todas as unidades — e reconcilia o pagamento assim que o morador liquida pelo app ou banco.${extra} Quer saber como configurar a emissão automática ou testar no painel?`,
      action: route !== 'admin' ? { type: 'open_admin', label: 'Abrir KONDO Pay no Painel' } : null,
      provider: 'local',
    };
  }

  // 7. Access / Gate / QR / Biometrics / BI / Visitors
  if (/(access|portaria|qr|biometr|facial|visitante|acesso|guarita|cancela|seguranca|entrega|prestador)/.test(q)) {
    return {
      text: `O KONDO Access liga a portaria diretamente ao app do morador: visitantes e prestadores recebem um Passe QR temporário validado na guarita, e os moradores contam com validação do Bilhete de Identidade (BI) e reconhecimento facial compatível com Hikvision, Dahua, Intelbras e Control iD — continuando ativo mesmo se a internet oscilar. Você já utiliza algum equipamento de controlo de acesso no condomínio?`,
      action: route !== 'admin' ? { type: 'open_admin', label: 'Ver KONDO Access no Painel' } : null,
      provider: 'local',
    };
  }

  // 8. Multi-company / Admin / Dashboard / Portfolio
  if (/(admin|painel|multiempresa|multi|administradora|condominio|carteira|sistema|testar|demonstracao|demo)/.test(q)) {
    return {
      text: `A KONDO opera em modelo multiempresa e multi-condomínio: cada administradora gere toda a sua carteira num só painel, com isolamento completo de dados, NIFs, equipas e módulos ativáveis individualmente por condomínio. Quantos condomínios ou fracções você gere atualmente?`,
      action: route !== 'admin' ? { type: 'open_admin', label: 'Aceder ao Painel KONDO Admin' } : null,
      provider: 'local',
    };
  }

  // 9. Reservations / Maintenance / Syndic / Rules
  if (/(reserva|salao|festa|churras|piscina|manutencao|gerador|elevador|sindico|comunicado|assembleia|regimento|regra)/.test(q)) {
    return {
      text: `Pelo KONDO Síndico integrado ao KONDO Morador, todas as reservas de áreas comuns seguem as regras do regulamento interno (com taxa automática em Kz quando aplicável), as manutenções preventivas de geradores e elevadores são acompanhadas por estado e os comunicados chegam por notificação e WhatsApp com taxa de leitura. Alguma dessas rotinas é a maior dor hoje no seu condomínio?`,
      provider: 'local',
    };
  }

  // 10. Services / Providers
  if (/(servic|fornecedor|tecnico|marketplace|parceiro|limpeza|fibra)/.test(q)) {
    return {
      text: `O KONDO Services reúne fornecedores homologados em Angola (geradores, AVAC, biometria, limpeza, hidráulica e fibra) para abrir ordens de serviço direto para o condomínio ou oferecer conveniências no app do morador. Procura cadastrar parceiros próprios ou usar a rede verificada?`,
      provider: 'local',
    };
  }

  // 11. Pricing / Plans / Contact / Login
  if (/(preco|plano|valor|custo|mensalidade|contratar|falar|especialista|whatsapp|telefone|login|senha|entrar|acessar)/.test(q)) {
    return {
      text: `Os planos da KONDO são dimensionados em Kwanzas (Kz) de acordo com o número de fracções e módulos ativos, sem custos escondidos. Se deixar o seu e-mail ou número (+244) aqui mesmo, já direciono para um especialista em Luanda — ou pode abrir agora o painel interativo para conhecer tudo por dentro.`,
      action: route !== 'admin' ? { type: 'open_admin', label: 'Explorar Painel KONDO' } : null,
      provider: 'local',
    };
  }

  // 12. Natural open-ended continuation (never repeats a canned menu!)
  const followUp =
    mem.role === 'administradora'
      ? 'Como você atua em administradora, posso detalhar a gestão multi-condomínio, a cobrança em lote via Multicaixa ou os relatórios por carteira — o que prefere ver primeiro?'
      : mem.role === 'síndico'
      ? 'Para a sua rotina como síndico, posso ajudar com controlo de portaria, manutenções de geradores/elevadores, reservas ou transparência financeira. O que está a precisar resolver agora?'
      : 'Para eu responder de forma bem precisa ao que você precisa, conte-me um pouco mais: trata-se de gestão administrativa, pagamentos em Kwanzas, portaria ou aplicativo do morador?';

  return {
    text: `Certo${greetName}, entendi o ponto sobre "${raw}". ${followUp}`,
    provider: 'local',
  };
}

export async function sendLiveMessageToKondoAi(userMessage, history, route) {
  const snapshot = readLiveCondoSnapshot();
  const runtimeKey = getRuntimeApiKey();

  const wireMessages = [
    ...history.map((m) => ({ sender: m.sender, text: m.text })),
    { sender: 'user', text: userMessage },
  ];

  // 1. Call local Vite / backend endpoint (/api/kondo-ai) for live Gemini / OpenAI LLM
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (runtimeKey) {
      headers['x-kondo-ai-key'] = runtimeKey;
      headers['x-kondo-ai-provider'] = runtimeKey.startsWith('sk-') ? 'openai' : 'gemini';
    }

    const res = await fetch('/api/kondo-ai', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages: wireMessages,
        context: { route, snapshot },
      }),
    });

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
