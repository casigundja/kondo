import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

function buildSystemPrompt(context = {}) {
  const routeLabel = context.route === 'admin' ? 'Painel Administrativo (/admin)' : 'Site Institucional (/)';
  const condoBlock = context.snapshot
    ? `Dados em tempo real do condomínio ativo no painel:
- Administradora: ${context.snapshot.orgName}
- Condomínio: ${context.snapshot.condoName} (${context.snapshot.location})
- Ocupação: ${context.snapshot.occupiedUnits}/${context.snapshot.totalUnits} fracções
- Entidade Multicaixa: ${context.snapshot.entity} | Quota mensal: ${context.snapshot.monthlyFeeKz} Kz
- Recebido no mês: ${context.snapshot.paidKz} Kz | Em atraso: ${context.snapshot.overdueKz} Kz (${context.snapshot.overdueCount} quotas)
- Portaria agora: ${context.snapshot.insideNow} pessoas no condomínio | Manutenções abertas: ${context.snapshot.openTickets}`
    : 'O visitante está a explorar o site institucional da KONDO.';

  return `Você é a assistente virtual ao vivo da KONDO — Gestão Inteligente de Comunidades (plataforma SaaS multiempresa e multi-condomínio para Angola, pt-AO).
Família oficial de 6 produtos:
- KONDO Admin: administração central multiempresa
- KONDO Síndico: gestão operacional dos condomínios (reservas, manutenções, comunicados, assembleias)
- KONDO Morador: aplicativo dos residentes
- KONDO Pay: pagamentos em Kwanzas (Kz), referências Multicaixa Express e balancete
- KONDO Access: controlo de acessos com biometria facial, validação de BI e Passes QR
- KONDO Services: serviços e fornecedores homologados em Angola

Contexto atual: ${routeLabel}
${condoBlock}

Regras de conversa ao vivo:
- Converse de forma natural, humana, educada e direta em português (pt-AO), como um atendimento ao vivo real.
- NUNCA responda com menus numerados robóticos nem mensagens padronizadas estilo SMS.
- Adapte cada resposta exatamente ao que o visitante escreveu e faça perguntas naturais quando ajudar a entender a necessidade (ex.: se é administradora, síndico ou morador).
- Mantenha respostas concisas (2 a 5 frases curtas), claras e úteis.`;
}

function kondoAiApiPlugin(mode) {
  const env = loadEnv(mode, process.cwd(), '');

  const attachMiddleware = (server) => {
    server.middlewares.use('/api/kondo-ai', async (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Method not allowed' }));
        return;
      }

      let rawBody = '';
      for await (const chunk of req) {
        rawBody += chunk;
      }

      let payload = {};
      try {
        payload = JSON.parse(rawBody || '{}');
      } catch {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
        return;
      }

      const messages = Array.isArray(payload.messages) ? payload.messages : [];
      const context = payload.context || {};
      const runtimeKey = String(req.headers['x-kondo-ai-key'] || '').trim();
      const runtimeProvider = String(req.headers['x-kondo-ai-provider'] || '').trim().toLowerCase();

      const geminiKey =
        (runtimeProvider === 'gemini' || !runtimeProvider) && runtimeKey && !runtimeKey.startsWith('sk-')
          ? runtimeKey
          : env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
      const openaiKey =
        (runtimeProvider === 'openai' || runtimeKey.startsWith('sk-')) && runtimeKey
          ? runtimeKey
          : env.OPENAI_API_KEY || process.env.OPENAI_API_KEY || '';

      const systemPrompt = buildSystemPrompt(context);

      // 1. Try Gemini 2.5 Flash if key available
      if (geminiKey) {
        try {
          const contents = messages.slice(-14).map((m) => ({
            role: m.sender === 'user' ? 'user' : 'model',
            parts: [{ text: String(m.text || '') }],
          }));

          const upstream = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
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
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ reply, provider: 'gemini' }));
              return;
            }
          }
        } catch {
          // Fall through to OpenAI or local live fallback
        }
      }

      // 2. Try OpenAI GPT-4o-mini if key available
      if (openaiKey) {
        try {
          const oaMessages = [
            { role: 'system', content: systemPrompt },
            ...messages.slice(-14).map((m) => ({
              role: m.sender === 'user' ? 'user' : 'assistant',
              content: String(m.text || ''),
            })),
          ];

          const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${openaiKey}`,
            },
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
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ reply, provider: 'openai' }));
              return;
            }
          }
        } catch {
          // Fall through
        }
      }

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ reply: null, provider: 'local' }));
    });
  };

  return {
    name: 'kondo-ai-api',
    configureServer: attachMiddleware,
    configurePreviewServer: attachMiddleware,
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), kondoAiApiPlugin(mode)],
}));
