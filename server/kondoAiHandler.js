/**
 * KONDO AI Server Middleware — Hardened HTTP Handler
 * - Limite de corpo (32 KB) contra abuso de memória (413)
 * - Rate limit deslizante por IP (30 req/min -> 429)
 * - Sanitização de mensagens e escopo de privacidade por perfil RBAC
 * - Timeout de upstream (15s) nas chamadas Gemini / OpenAI
 * - Cabeçalhos de segurança (X-Content-Type-Options, Cache-Control)
 */

const MAX_BODY_BYTES = 32 * 1024;
const MAX_MESSAGES = 14;
const MAX_MESSAGE_CHARS = 1200;
const UPSTREAM_TIMEOUT_MS = 15000;

function sanitizeText(value, maxLen = 160) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function buildSystemPrompt(context = {}) {
  const route = context.route;
  const routeLabel =
    route === 'admin'
      ? 'Painel Autenticado (/admin)'
      : route === 'login'
      ? 'Portal de Login (/login)'
      : 'Site Institucional (/)';

  const snap = context.snapshot && typeof context.snapshot === 'object' ? context.snapshot : null;
  let condoBlock = 'O visitante está a explorar o site público ou a página de login da KONDO.';

  if (snap && snap.scope === 'management') {
    condoBlock = `Dados em tempo real do condomínio ativo (perfil Gestão):
- Administradora: ${sanitizeText(snap.orgName, 80)}
- Condomínio: ${sanitizeText(snap.condoName, 80)} (${sanitizeText(snap.location, 80)})
- Ocupação: ${Number(snap.occupiedUnits || 0)}/${Number(snap.totalUnits || 0)} fracções
- Entidade Multicaixa: ${sanitizeText(snap.entity, 12)} | Quota mensal: ${Number(snap.monthlyFeeKz || 0)} Kz
- Recebido no mês: ${Number(snap.paidKz || 0)} Kz | Em atraso: ${Number(snap.overdueKz || 0)} Kz (${Number(snap.overdueCount || 0)} quotas)
- Portaria agora: ${Number(snap.insideNow || 0)} pessoas no condomínio | Manutenções abertas: ${Number(snap.openTickets || 0)}`;
  } else if (snap && snap.scope === 'resident') {
    condoBlock = `Dados privados da fracção autenticada (KONDO Morador — nunca partilhe dados de outras unidades):
- Condomínio: ${sanitizeText(snap.condoName, 80)}
- Fracção: ${sanitizeText(snap.unit, 60)} (${sanitizeText(snap.residentName, 60)})
- Entidade Multicaixa: ${sanitizeText(snap.entity, 12)}
- Saldo em aberto da unidade: ${Number(snap.myOpenKz || 0)} Kz (${Number(snap.myUnpaidCount || 0)} quota(s) por pagar)
- Passes QR ativos da unidade: ${Number(snap.myActivePasses || 0)}`;
  } else if (snap && snap.scope === 'concierge') {
    condoBlock = `Dados operacionais da guarita (KONDO Access — sem dados financeiros):
- Condomínio: ${sanitizeText(snap.condoName, 80)}
- Pessoas atualmente no condomínio: ${Number(snap.insideNow || 0)}
- Ocorrências operacionais abertas: ${Number(snap.openTickets || 0)}`;
  }

  return `É a assistente virtual ao vivo da KONDO — Gestão Inteligente de Comunidades (plataforma SaaS multiempresa e multi-condomínio em português de Angola, pt-AO).
Família oficial de 6 produtos:
- KONDO Admin: administração central multiempresa
- KONDO Síndico: gestão operacional dos condomínios (reservas, manutenções, comunicados, assembleias)
- KONDO Morador: aplicação dos residentes
- KONDO Pay: pagamentos em Kwanzas (Kz), referências Multicaixa Express e balancete
- KONDO Access: controlo de acessos com biometria facial, validação de BI e Passes QR
- KONDO Services: serviços e fornecedores homologados em Angola

Contexto atual: ${routeLabel}
${condoBlock}

Regras de conversa ao vivo:
- Converse de forma natural, humana, educada e direta em português de Angola (pt-AO), como um atendimento ao vivo real.
- NUNCA responda com menus numerados robóticos nem mensagens padronizadas estilo SMS.
- Respeite estritamente a privacidade: nunca invente nem revele dados financeiros de terceiros.
- Adapte cada resposta exatamente ao que o utilizador escreveu e mantenha respostas concisas (2 a 5 frases curtas).`;
}

function writeJson(res, statusCode, data, extraHeaders = {}) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(data));
}

export function createKondoAiMiddleware({
  env = {},
  rateLimitMax = 30,
  rateLimitWindowMs = 60_000,
  rateLimitStore = new Map(),
  fetchImpl = globalThis.fetch,
} = {}) {
  const hitsByIp = rateLimitStore;

  function checkRateLimit(ip) {
    const now = Date.now();
    if (hitsByIp.size > 1000) {
      for (const [k, list] of hitsByIp.entries()) {
        if (!list.some((ts) => now - ts < rateLimitWindowMs)) hitsByIp.delete(k);
      }
    }
    const list = (hitsByIp.get(ip) || []).filter((ts) => now - ts < rateLimitWindowMs);
    if (list.length >= rateLimitMax) {
      hitsByIp.set(ip, list);
      const retrySec = Math.max(1, Math.ceil((rateLimitWindowMs - (now - list[0])) / 1000));
      return { allowed: false, retrySec };
    }
    list.push(now);
    hitsByIp.set(ip, list);
    return { allowed: true, retrySec: 0 };
  }

  return async function kondoAiMiddleware(req, res) {
    if (req.method !== 'POST') {
      writeJson(res, 405, { error: 'Method not allowed' }, { Allow: 'POST' });
      return;
    }

    const clientIp = String(
      req.headers?.['cf-connecting-ip'] ||
        req.headers?.['x-forwarded-for']?.split(',')[0] ||
        req.socket?.remoteAddress ||
        'local'
    ).trim();

    const rl = checkRateLimit(clientIp);
    if (!rl.allowed) {
      writeJson(
        res,
        429,
        { error: 'Demasiadas mensagens em pouco tempo. Aguarde alguns segundos.' },
        { 'Retry-After': String(rl.retrySec) }
      );
      return;
    }

    let rawBody = '';
    let byteCount = 0;
    try {
      for await (const chunk of req) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
        byteCount += buf.length;
        if (byteCount > MAX_BODY_BYTES) {
          writeJson(res, 413, { error: 'Payload too large (max 32KB)' });
          return;
        }
        rawBody += buf.toString('utf8');
      }
    } catch {
      writeJson(res, 400, { error: 'Failed to read request body' });
      return;
    }

    let payload = {};
    try {
      payload = JSON.parse(rawBody || '{}');
    } catch {
      writeJson(res, 400, { error: 'Invalid JSON' });
      return;
    }

    const rawMessages = Array.isArray(payload.messages) ? payload.messages : [];
    const messages = rawMessages
      .slice(-MAX_MESSAGES)
      .map((m) => ({
        sender: m?.sender === 'user' ? 'user' : 'ai',
        text: String(m?.text || '').trim().slice(0, MAX_MESSAGE_CHARS),
      }))
      .filter((m) => m.text.length > 0);

    const context = payload.context && typeof payload.context === 'object' ? payload.context : {};
    const geminiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
    const openaiKey = env.OPENAI_API_KEY || process.env.OPENAI_API_KEY || '';

    const systemPrompt = buildSystemPrompt(context);

    // 1. Try Gemini 2.5 Flash if key available
    if (geminiKey && typeof fetchImpl === 'function') {
      try {
        const contents = messages.map((m) => ({
          role: m.sender === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        }));

        const upstream = await fetchImpl(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': geminiKey,
            },
            signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: { temperature: 0.7, maxOutputTokens: 420 },
            }),
          }
        );

        if (upstream.ok) {
          const data = await upstream.json();
          const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (reply) {
            writeJson(res, 200, { reply, provider: 'gemini' });
            return;
          }
        }
      } catch {
        // Fall through to OpenAI or local live fallback
      }
    }

    // 2. Try OpenAI GPT-4o-mini if key available
    if (openaiKey && typeof fetchImpl === 'function') {
      try {
        const oaMessages = [
          { role: 'system', content: systemPrompt },
          ...messages.map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
        ];

        const upstream = await fetchImpl('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: oaMessages,
            temperature: 0.7,
            max_tokens: 420,
          }),
        });

        if (upstream.ok) {
          const data = await upstream.json();
          const reply = data?.choices?.[0]?.message?.content?.trim();
          if (reply) {
            writeJson(res, 200, { reply, provider: 'openai' });
            return;
          }
        }
      } catch {
        // Fall through
      }
    }

    // 3. Try Cloudflare Workers AI (native edge binding, zero external API key required)
    if (env.AI && typeof env.AI.run === 'function') {
      const cfMessages = [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
      ];
      const candidateModels = [
        env.WORKERS_AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        '@cf/mistralai/mistral-small-3.1-24b-instruct',
      ];
      for (const model of candidateModels) {
        try {
          const cfResult = await env.AI.run(model, {
            messages: cfMessages,
            temperature: 0.65,
            max_tokens: 420,
          });
          const reply = String(
            cfResult?.response ||
              cfResult?.choices?.[0]?.message?.content ||
              ''
          ).trim();
          if (reply) {
            writeJson(res, 200, { reply, provider: 'cloudflare-ai', model });
            return;
          }
        } catch {
          // Try next model or fall through to local live fallback
        }
      }
    }

    writeJson(res, 200, { reply: null, provider: 'local' });
  };
}
