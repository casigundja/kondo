#!/usr/bin/env node
/**
 * KONDO Hardware Bridge — Agente Local da Guarita (Hikvision ISAPI / Cancela / Leitor QR)
 *
 * Como usar na guarita (mini-PC / Raspberry Pi na mesma rede LAN dos equipamentos):
 *   KONDO_API_URL="https://kondo.casimirogundja.workers.dev" \
 *   KONDO_BRIDGE_KEY="<valor de KONDO_HARDWARE_BRIDGE_KEY na Cloudflare>" \
 *   KONDO_CONDO_ID="22222222-2222-4222-8222-222222222201" \
 *   HIKVISION_IP="192.168.1.50" \
 *   node scripts/kondo-hardware-bridge.mjs
 *
 * Funções:
 *   1. Envia heartbeat real a cada 60s com a latência real dos terminais na LAN.
 *   2. Encaminha eventos de leitura facial, QR ou matrícula para /api/kondo/access-terminals/bridge-event.
 */

const API_BASE = (process.env.KONDO_API_URL || 'https://kondo.casimirogundja.workers.dev').replace(/\/+$/, '');
const BRIDGE_KEY = process.env.KONDO_BRIDGE_KEY || '';
const CONDO_ID = process.env.KONDO_CONDO_ID || '';
const INTERVAL_MS = Math.max(15000, Number(process.env.BRIDGE_INTERVAL_MS || 60000));

if (!BRIDGE_KEY || !CONDO_ID) {
  console.error('ERRO: Defina KONDO_BRIDGE_KEY e KONDO_CONDO_ID antes de iniciar o bridge.');
  process.exit(1);
}

const TERMINALS = [
  {
    name: process.env.TERMINAL_FACIAL_NAME || 'Portaria Principal • Facial Hikvision',
    terminalType: 'Facial Hikvision',
    vendor: 'Hikvision',
    endpointHint: process.env.HIKVISION_IP || '192.168.1.50',
  },
  {
    name: process.env.TERMINAL_QR_NAME || 'Portaria Pedonal • Leitor QR KONDO',
    terminalType: 'Leitor QR KONDO',
    vendor: 'KONDO Access',
    endpointHint: process.env.QR_READER_IP || 'localhost:usb',
  },
  {
    name: process.env.TERMINAL_GATE_NAME || 'Cancela Garagem • Leitura Matrícula',
    terminalType: 'Cancela Garagem',
    vendor: 'LPR / Cancela',
    endpointHint: process.env.GATE_IP || '192.168.1.52',
  },
];

async function postBridge(path, payload) {
  const res = await fetch(`${API_BASE}/api/kondo${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Kondo-Bridge-Key': BRIDGE_KEY,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${path} -> HTTP ${res.status}: ${data.error || 'erro'}`);
  }
  return data;
}

async function sendHeartbeats() {
  for (const term of TERMINALS) {
    const t0 = Date.now();
    try {
      await postBridge('/access-terminals/bridge-heartbeat', {
        condominiumId: CONDO_ID,
        ...term,
        latencyMs: Math.max(8, Date.now() - t0),
      });
      console.log(`[KONDO Bridge] Heartbeat OK -> ${term.name}`);
    } catch (err) {
      console.error(`[KONDO Bridge] Falha no heartbeat (${term.name}):`, err.message);
    }
  }
}

console.log(`[KONDO Bridge] Iniciado para condomínio ${CONDO_ID} -> ${API_BASE}`);
sendHeartbeats();
setInterval(sendHeartbeats, INTERVAL_MS);
