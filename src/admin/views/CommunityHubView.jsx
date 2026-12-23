import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  Package,
  Plus,
  Printer,
  QrCode,
  Trash2,
  Vote,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { KondoQrCode } from '../components/KondoQrCode';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';
import { formatAngolaDateTime } from '../utils/angolaTime';
import { downloadKondoExcel } from '../utils/kondoExcel';

const DOC_CATEGORIES = ['Regulamento', 'Balancete', 'Ata', 'Contrato', 'Manual'];

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeUnitClient(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function CommunityHubView({ searchQuery = '' }) {
  const {
    activeRole,
    activeCondo,
    activeResident,
    residents,
    parcels,
    assemblies,
    documents,
    addParcel,
    deliverParcel,
    addAssembly,
    voteAssembly,
    closeAssembly,
    addDocument,
    deleteDocument,
    sendWhatsAppAuto,
    notify,
  } = useKondoStore();

  const isManager =
    activeRole === 'SUPER_ADMIN' ||
    activeRole === 'TENANT_ADMIN' ||
    activeRole === 'CONDO_MANAGER';
  const isConcierge = activeRole === 'STAFF_CONCIERGE';
  const isResident = activeRole === 'RESIDENT_OWNER';
  const assembliesEnabled = activeCondo?.modules?.assemblies !== false;

  const [subTab, setSubTab] = useState('parcels');
  const effectiveSubTab = (!assembliesEnabled || isConcierge) && subTab === 'assemblies' ? 'parcels' : subTab;
  const [formOpen, setFormOpen] = useState(null); // 'parcel' | 'assembly' | 'document' | null
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [parcelStatusFilter, setParcelStatusFilter] = useState('all'); // 'all' | 'waiting' | 'delivered'
  const [docCategoryFilter, setDocCategoryFilter] = useState('all');

  // Modals
  const [qrParcel, setQrParcel] = useState(null);
  const [deleteTargetDoc, setDeleteTargetDoc] = useState(null);
  const [deleteErr, setDeleteErr] = useState('');
  const [deletingDoc, setDeletingDoc] = useState(false);

  // Parcel form
  const [parcelResidentId, setParcelResidentId] = useState('');
  const [parcelUnit, setParcelUnit] = useState('');
  const [parcelRecipient, setParcelRecipient] = useState('');
  const [parcelCarrier, setParcelCarrier] = useState('DHL / Estafeta');
  const [parcelDesc, setParcelDesc] = useState('');

  // Assembly form
  const [asmTitle, setAsmTitle] = useState('');
  const [asmDesc, setAsmDesc] = useState('');
  const [asmDate, setAsmDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [asmOptions, setAsmOptions] = useState('A favor, Contra, Abstenção');

  // Document form
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('Regulamento');
  const [docPeriod, setDocPeriod] = useState('2026');
  const [docUrl, setDocUrl] = useState('');
  const [docSummary, setDocSummary] = useState('');

  // Inline PIN input for parcel delivery
  const [pinDrafts, setPinDrafts] = useState({});

  const q = (searchQuery || '').trim().toLowerCase();

  const residentScopedParcels = useMemo(() => {
    if (!isResident || !activeResident) return parcels;
    const myUnitKey = normalizeUnitClient(activeResident.unit);
    return parcels.filter(
      (p) =>
        p.resident_id === activeResident.id ||
        (myUnitKey && normalizeUnitClient(p.unit) === myUnitKey)
    );
  }, [parcels, isResident, activeResident]);

  const filteredParcels = useMemo(() => {
    let list = residentScopedParcels;
    if (parcelStatusFilter === 'waiting') {
      list = list.filter((p) => p.status !== 'Entregue');
    } else if (parcelStatusFilter === 'delivered') {
      list = list.filter((p) => p.status === 'Entregue');
    }
    if (!q) return list;
    return list.filter(
      (p) =>
        String(p.unit || '').toLowerCase().includes(q) ||
        String(p.recipientName || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q) ||
        String(p.carrier || '').toLowerCase().includes(q) ||
        String(p.receivedBy || '').toLowerCase().includes(q)
    );
  }, [residentScopedParcels, parcelStatusFilter, q]);

  const filteredAssemblies = useMemo(() => {
    if (!q) return assemblies;
    return assemblies.filter(
      (a) =>
        String(a.title || '').toLowerCase().includes(q) ||
        String(a.description || '').toLowerCase().includes(q) ||
        String(a.status || '').toLowerCase().includes(q) ||
        (a.options || []).some((opt) => String(opt).toLowerCase().includes(q))
    );
  }, [assemblies, q]);

  const filteredDocs = useMemo(() => {
    let list = documents;
    if (docCategoryFilter !== 'all') {
      list = list.filter((d) => d.category === docCategoryFilter);
    }
    if (!q) return list;
    return list.filter(
      (d) =>
        String(d.title || '').toLowerCase().includes(q) ||
        String(d.category || '').toLowerCase().includes(q) ||
        String(d.summary || '').toLowerCase().includes(q) ||
        String(d.referencePeriod || '').toLowerCase().includes(q)
    );
  }, [documents, docCategoryFilter, q]);

  const parcelPagination = usePagination(filteredParcels, { defaultPageSize: 8, pageSizeOptions: [5, 8, 15, 30] });
  const docPagination = usePagination(filteredDocs, { defaultPageSize: 8, pageSizeOptions: [5, 8, 15, 30] });

  const waitingParcels = residentScopedParcels.filter((p) => p.status !== 'Entregue').length;
  const openAssemblies = assemblies.filter((a) => a.status === 'Aberta').length;
  const totalVotesCast = assemblies.reduce((sum, a) => sum + Number(a.totalVotes || 0), 0);
  const quorumUniverse = Math.max(
    Number(activeCondo?.occupiedUnits || 0),
    residents.length,
    Number(activeCondo?.totalUnits || 0),
    1
  );

  const handleCopyPin = (parcel) => {
    const code = String(parcel.pickupCode || '').trim();
    if (!code) return;
    try {
      navigator.clipboard?.writeText(code);
    } catch {}
    notify?.(`Código PIN ${code} copiado para a área de transferência.`, 'info');
  };

  const handleNotifyParcelWhatsApp = async (parcel) => {
    const matchedRes = residents.find(
      (r) =>
        r.id === parcel.resident_id ||
        normalizeUnitClient(r.unit) === normalizeUnitClient(parcel.unit) ||
        r.name === parcel.recipientName
    );
    const text = [
      `Olá ${parcel.recipientName} (${parcel.unit} • ${activeCondo?.name || 'Condomínio'}).`,
      `Chegou uma encomenda na portaria: *${parcel.description}* (${parcel.carrier || 'Portaria'}).`,
      'Abra a aplicação *KONDO Morador* → Encomendas para consultar o seu código PIN de 6 dígitos e efetuar o levantamento.',
    ].join('\n');
    const dispatch = await sendWhatsAppAuto({
      residentId: matchedRes?.id,
      phone: matchedRes?.phone || '',
      text,
    });
    if (!dispatch?.sent) {
      const url = dispatch?.fallbackUrl || `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      notify?.(`WhatsApp aberto para avisar ${parcel.recipientName} sobre a encomenda.`, 'info');
    }
  };

  const handleExportParcelsExcel = () => {
    if (filteredParcels.length === 0) {
      notify?.('Nenhuma encomenda para exportar no filtro atual.', 'info');
      return;
    }
    const expWaiting = filteredParcels.filter((p) => p.status !== 'Entregue').length;
    const expDelivered = filteredParcels.filter((p) => p.status === 'Entregue').length;
    downloadKondoExcel({
      filename: `kondo-encomendas-${String(activeCondo?.code || 'kondo').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'Encomendas KONDO',
      title: `Registo de Encomendas — ${activeCondo?.name || 'Condomínio'}`,
      subtitle: `Filtro: ${parcelStatusFilter === 'waiting' ? 'Por levantar' : parcelStatusFilter === 'delivered' ? 'Entregues' : 'Todas'}`,
      summary: [
        { label: 'Encomendas Exportadas', value: filteredParcels.length, tone: 'navy' },
        { label: 'Por Levantar', value: expWaiting, tone: 'warn' },
        { label: 'Entregues', value: expDelivered, tone: 'ok' },
      ],
      columns: [
        { header: 'Destinatário', bold: true, minWidth: 22, maxWidth: 28 },
        { header: 'Fracção', bold: true, minWidth: 18, maxWidth: 24 },
        { header: 'Descrição', minWidth: 26, maxWidth: 36 },
        { header: 'Transportadora', minWidth: 18, maxWidth: 24 },
        { header: 'Recepção (WAT)', align: 'center', minWidth: 18, maxWidth: 22 },
        { header: 'Recebido por', minWidth: 18, maxWidth: 24 },
        { header: 'Entrega (WAT)', align: 'center', minWidth: 18, maxWidth: 22 },
        { header: 'Estado', align: 'center', minWidth: 18, maxWidth: 22 },
      ],
      rows: filteredParcels.map((p) => [
        p.recipientName,
        p.unit,
        p.description,
        p.carrier || '—',
        p.createdAt ? formatAngolaDateTime(p.createdAt) : '—',
        p.receivedBy || 'Portaria',
        p.deliveredAt ? formatAngolaDateTime(p.deliveredAt) : '—',
        { value: p.status, tone: p.status === 'Entregue' ? 'ok' : 'warn' },
      ]),
    });
    notify?.(`${pluralize(filteredParcels.length, 'encomenda exportada', 'encomendas exportadas')} em Excel (.xlsx).`, 'info');
  };

  const handleDeliverParcel = async (parcelId) => {
    const res = await deliverParcel(parcelId, pinDrafts[parcelId] || '');
    if (res?.ok) {
      setPinDrafts((cur) => {
        const next = { ...cur };
        delete next[parcelId];
        return next;
      });
    }
  };

  const handleSubmitParcel = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!parcelUnit.trim() || !parcelRecipient.trim() || !parcelDesc.trim()) {
      setFormError('Preencha fracção, destinatário e descrição da encomenda.');
      return;
    }
    setSubmitting(true);
    const res = await addParcel({
      residentId: parcelResidentId || undefined,
      unit: parcelUnit.trim(),
      recipientName: parcelRecipient.trim(),
      carrier: parcelCarrier.trim() || 'Estafeta / Correios',
      description: parcelDesc.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error || 'Erro ao registar encomenda.');
      return;
    }
    setParcelResidentId('');
    setParcelUnit('');
    setParcelRecipient('');
    setParcelDesc('');
    setFormOpen(null);
  };

  const handleSubmitAssembly = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!asmTitle.trim() || !asmDesc.trim()) {
      setFormError('Preencha título e ordem de trabalhos.');
      return;
    }
    const opts = asmOptions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (opts.length < 2) {
      setFormError('Indique pelo menos 2 opções separadas por vírgula.');
      return;
    }
    setSubmitting(true);
    const res = await addAssembly({
      title: asmTitle.trim(),
      description: asmDesc.trim(),
      meetingDate: asmDate,
      options: opts,
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error || 'Erro ao criar assembleia.');
      return;
    }
    setAsmTitle('');
    setAsmDesc('');
    setFormOpen(null);
  };

  const handleSubmitDocument = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!docTitle.trim()) {
      setFormError('Indique o título do documento.');
      return;
    }
    setSubmitting(true);
    const res = await addDocument({
      title: docTitle.trim(),
      category: docCategory,
      referencePeriod: docPeriod.trim() || '2026',
      fileUrl: docUrl.trim(),
      summary: docSummary.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error || 'Erro ao publicar documento.');
      return;
    }
    setDocTitle('');
    setDocUrl('');
    setDocSummary('');
    setFormOpen(null);
  };

  const handleConfirmDeleteDoc = async () => {
    if (!deleteTargetDoc || deletingDoc) return;
    setDeletingDoc(true);
    setDeleteErr('');
    const res = await deleteDocument(deleteTargetDoc.id);
    setDeletingDoc(false);
    if (!res?.ok) {
      setDeleteErr(res?.error || 'Não foi possível remover este documento.');
      return;
    }
    setDeleteTargetDoc(null);
  };

  const handleResidentSelect = (resId) => {
    setParcelResidentId(resId);
    const match = residents.find((r) => r.id === resId);
    if (match) {
      setParcelUnit(match.unit);
      setParcelRecipient(match.name);
    }
  };

  const printAssemblyMinutes = (asm) => {
    const total = Math.max(0, Number(asm.totalVotes || 0));
    const quorumPct = Math.min(100, Math.round((total / quorumUniverse) * 100));
    const rowsHtml = (asm.options || [])
      .map((opt) => {
        const count = Number(asm.counts?.[opt] || 0);
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return `<tr><td>${escapeHtml(opt)}</td><td style="text-align:right;font-weight:700">${count}</td><td style="text-align:right;font-weight:700;color:#167C80">${pct}%</td></tr>`;
      })
      .join('');

    const w = window.open('', '_blank', 'width=780,height=680');
    if (!w) {
      notify?.('Permita janelas pop-up no navegador para imprimir a ata.', 'info');
      return;
    }
    w.opener = null;
    w.document.write(`<!doctype html>
<html lang="pt-AO"><head><meta charset="utf-8" /><title>Ata — ${escapeHtml(asm.title)}</title>
<style>
  body { font-family: Manrope, system-ui, sans-serif; color: #142B4A; margin: 36px; line-height: 1.5; }
  .head { border-bottom: 3px solid #167C80; padding-bottom: 14px; margin-bottom: 20px; }
  .brand { font-size: 12px; font-weight: 800; letter-spacing: 0.08em; color: #167C80; text-transform: uppercase; }
  h1 { margin: 6px 0 4px; font-size: 22px; }
  .meta { font-size: 13px; color: #536379; }
  .box { background: #F4F7FA; border: 1px solid #DCE5EE; border-radius: 10px; padding: 14px 16px; margin: 16px 0; font-size: 13.5px; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; }
  th, td { padding: 10px 12px; border-bottom: 1px solid #DCE5EE; text-align: left; font-size: 13.5px; }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #536379; }
  .foot { margin-top: 32px; font-size: 11.5px; color: #637792; display: flex; justify-content: space-between; }
</style></head><body>
  <div class="head">
    <div class="brand">KONDO • Resumo de Ata de Assembleia Digital</div>
    <h1>${escapeHtml(asm.title)}</h1>
    <div class="meta">${escapeHtml(activeCondo?.name || '')} • Sessão: ${escapeHtml(asm.meetingDate)} • Estado: ${escapeHtml(asm.status)}</div>
  </div>
  <div class="box"><strong>Ordem de Trabalhos:</strong><br/>${escapeHtml(asm.description)}</div>
  <div class="meta"><strong>Participação / Quórum:</strong> ${total} de ${quorumUniverse} frações (${quorumPct}%)</div>
  <table>
    <thead><tr><th>Opção</th><th style="text-align:right">Votos</th><th style="text-align:right">Percentagem</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="foot">
    <span>Emitido em ${escapeHtml(formatAngolaDateTime(new Date().toISOString()))} WAT</span>
    <span>Registo auditável KONDO — 1 voto por fracção</span>
  </div>
  <script>window.onload = function () { window.print(); };</script>
</body></html>`);
    w.document.close();
  };

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Encomendas, Assembleias &amp; Documentos</h1>
          <p>
            <strong>{activeCondo?.name}</strong> • Entregas com código PIN na portaria, votações auditáveis em assembleia digital e transparência documental.
          </p>
        </div>
        <div className="ka-actions-row">
          {effectiveSubTab === 'parcels' && (isManager || isConcierge) && (
            <button
              type="button"
              className="ka-btn ka-btn-teal"
              onClick={() => {
                setFormError('');
                setFormOpen('parcel');
              }}
            >
              <Plus size={15} />
              Registar Encomenda
            </button>
          )}
          {effectiveSubTab === 'assemblies' && isManager && assembliesEnabled && (
            <button
              type="button"
              className="ka-btn ka-btn-teal"
              onClick={() => {
                setFormError('');
                setFormOpen('assembly');
              }}
            >
              <Plus size={15} />
              Nova Assembleia
            </button>
          )}
          {effectiveSubTab === 'documents' && isManager && (
            <button
              type="button"
              className="ka-btn ka-btn-teal"
              onClick={() => {
                setFormError('');
                setFormOpen('document');
              }}
            >
              <Plus size={15} />
              Publicar Documento
            </button>
          )}
        </div>
      </div>

      {/* 4 Standardized KPI Cards */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Encomendas por Levantar"
          value={waitingParcels}
          icon={<Package />}
          tone="warn"
          meta="Com código PIN de segurança"
          actionLabel={effectiveSubTab !== 'parcels' ? 'Ver →' : undefined}
          onAction={
            effectiveSubTab !== 'parcels'
              ? () => {
                  setSubTab('parcels');
                  setParcelStatusFilter('waiting');
                }
              : undefined
          }
        />
        <KpiCard
          label="Total de Encomendas"
          value={residentScopedParcels.length}
          icon={<CheckCircle2 />}
          tone="teal"
          meta="Registo auditado na portaria"
          actionLabel={effectiveSubTab !== 'parcels' ? 'Abrir →' : undefined}
          onAction={
            effectiveSubTab !== 'parcels'
              ? () => {
                  setSubTab('parcels');
                  setParcelStatusFilter('all');
                }
              : undefined
          }
        />
        {!isConcierge && assembliesEnabled && (
          <KpiCard
            label="Assembleias Abertas"
            value={openAssemblies}
            icon={<Vote />}
            tone="mint"
            meta={`${pluralize(totalVotesCast, 'voto registado', 'votos registados')}`}
            actionLabel={effectiveSubTab !== 'assemblies' ? 'Abrir →' : undefined}
            onAction={effectiveSubTab !== 'assemblies' ? () => setSubTab('assemblies') : undefined}
          />
        )}
        <KpiCard
          label="Documentos Publicados"
          value={documents.length}
          icon={<FileText />}
          tone="navy"
          meta="Regulamentos, atas e balancetes"
          actionLabel={effectiveSubTab !== 'documents' ? 'Abrir →' : undefined}
          onAction={effectiveSubTab !== 'documents' ? () => setSubTab('documents') : undefined}
        />
      </div>

      {/* Sub-navigation tabs */}
      <div className="ka-tabs" role="tablist" style={{ marginBottom: '16px' }}>
        <button
          type="button"
          className={`ka-tab${effectiveSubTab === 'parcels' ? ' active' : ''}`}
          onClick={() => setSubTab('parcels')}
        >
          Encomendas ({residentScopedParcels.length})
        </button>
        {!isConcierge && assembliesEnabled && (
          <button
            type="button"
            className={`ka-tab${effectiveSubTab === 'assemblies' ? ' active' : ''}`}
            onClick={() => setSubTab('assemblies')}
          >
            Assembleias ({assemblies.length})
          </button>
        )}
        <button
          type="button"
          className={`ka-tab${effectiveSubTab === 'documents' ? ' active' : ''}`}
          onClick={() => setSubTab('documents')}
        >
          Documentos ({documents.length})
        </button>
      </div>

      {/* Inline creation card (clean modal-free quick flow) */}
      {formOpen === 'parcel' && (
        <section className="ka-card" style={{ marginBottom: '16px', borderColor: '#167C80' }}>
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Registar Nova Encomenda na Portaria</div>
              <div className="ka-card-sub">Será gerado automaticamente um código PIN de 6 dígitos para levantamento seguro.</div>
            </div>
            <button type="button" className="ka-modal-close" onClick={() => setFormOpen(null)} aria-label="Fechar">
              <X size={16} />
            </button>
          </div>
          <form className="ka-card-body" onSubmit={handleSubmitParcel} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {residents.length > 0 && (
              <div className="ka-field">
                <label>Selecionar morador (recomendado — associa automaticamente ao portal do morador)</label>
                <select
                  className="ka-select"
                  value={parcelResidentId}
                  onChange={(e) => handleResidentSelect(e.target.value)}
                >
                  <option value="">Escolher da lista de moradores...</option>
                  {residents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.unit} — {r.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div className="ka-field">
                <label>Fracção *</label>
                <input
                  className="ka-input"
                  value={parcelUnit}
                  onChange={(e) => {
                    setParcelResidentId('');
                    setParcelUnit(e.target.value);
                  }}
                  placeholder="Ex.: Bloco A • Apt 204"
                  required
                />
              </div>
              <div className="ka-field">
                <label>Destinatário *</label>
                <input
                  className="ka-input"
                  value={parcelRecipient}
                  onChange={(e) => setParcelRecipient(e.target.value)}
                  placeholder="Nome do morador"
                  required
                />
              </div>
              <div className="ka-field">
                <label>Transportadora</label>
                <input
                  className="ka-input"
                  value={parcelCarrier}
                  onChange={(e) => setParcelCarrier(e.target.value)}
                  placeholder="DHL, Correios, Tupuca..."
                />
              </div>
            </div>
            <div className="ka-field">
              <label>Descrição da encomenda *</label>
              <input
                className="ka-input"
                value={parcelDesc}
                onChange={(e) => setParcelDesc(e.target.value)}
                placeholder="Ex.: Caixa média castanha com documento registado"
                required
              />
            </div>
            {formError && <p style={{ fontSize: '12.5px', color: '#B42318', fontWeight: 700 }}>{formError}</p>}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button type="button" className="ka-btn ka-btn-outline" onClick={() => setFormOpen(null)}>Cancelar</button>
              <button type="submit" className="ka-btn ka-btn-teal" disabled={submitting}>
                {submitting ? 'A guardar...' : 'Gerar PIN & Registar'}
              </button>
            </div>
          </form>
        </section>
      )}

      {formOpen === 'assembly' && (
        <section className="ka-card" style={{ marginBottom: '16px', borderColor: '#167C80' }}>
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Criar Assembleia Digital / Votação</div>
              <div className="ka-card-sub">Cada fracção tem direito a apenas 1 voto auditável.</div>
            </div>
            <button type="button" className="ka-modal-close" onClick={() => setFormOpen(null)} aria-label="Fechar">
              <X size={16} />
            </button>
          </div>
          <form className="ka-card-body" onSubmit={handleSubmitAssembly} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div className="ka-field">
                <label>Título da Assembleia *</label>
                <input className="ka-input" value={asmTitle} onChange={(e) => setAsmTitle(e.target.value)} placeholder="Ex.: Aprovação da Pintura da Fachada" required />
              </div>
              <div className="ka-field">
                <label>Data da Sessão</label>
                <input className="ka-input" type="date" value={asmDate} onChange={(e) => setAsmDate(e.target.value)} />
              </div>
            </div>
            <div className="ka-field">
              <label>Ordem de Trabalhos *</label>
              <textarea className="ka-input" rows={3} style={{ paddingTop: '10px', height: 'auto' }} value={asmDesc} onChange={(e) => setAsmDesc(e.target.value)} placeholder="Descreva a proposta submetida à votação..." required />
            </div>
            <div className="ka-field">
              <label>Opções de voto (separadas por vírgula)</label>
              <input className="ka-input" value={asmOptions} onChange={(e) => setAsmOptions(e.target.value)} />
            </div>
            {formError && <p style={{ fontSize: '12.5px', color: '#B42318', fontWeight: 700 }}>{formError}</p>}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button type="button" className="ka-btn ka-btn-outline" onClick={() => setFormOpen(null)}>Cancelar</button>
              <button type="submit" className="ka-btn ka-btn-teal" disabled={submitting}>
                {submitting ? 'A publicar...' : 'Abrir Votação'}
              </button>
            </div>
          </form>
        </section>
      )}

      {formOpen === 'document' && (
        <section className="ka-card" style={{ marginBottom: '16px', borderColor: '#167C80' }}>
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Publicar Documento de Transparência</div>
              <div className="ka-card-sub">Disponível imediatamente para moradores e síndicos deste condomínio.</div>
            </div>
            <button type="button" className="ka-modal-close" onClick={() => setFormOpen(null)} aria-label="Fechar">
              <X size={16} />
            </button>
          </div>
          <form className="ka-card-body" onSubmit={handleSubmitDocument} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div className="ka-field">
                <label>Título *</label>
                <input className="ka-input" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Ex.: Balancete Mensal — Março 2026" required />
              </div>
              <div className="ka-field">
                <label>Categoria</label>
                <select className="ka-select" value={docCategory} onChange={(e) => setDocCategory(e.target.value)}>
                  {DOC_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="ka-field">
                <label>Período</label>
                <input className="ka-input" value={docPeriod} onChange={(e) => setDocPeriod(e.target.value)} placeholder="Ex.: 2026-03" />
              </div>
            </div>
            <div className="ka-field">
              <label>Link do PDF / Ficheiro (opcional, https://...)</label>
              <input className="ka-input" value={docUrl} onChange={(e) => setDocUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div className="ka-field">
              <label>Resumo</label>
              <input className="ka-input" value={docSummary} onChange={(e) => setDocSummary(e.target.value)} placeholder="Breve nota explicativa para os moradores" />
            </div>
            {formError && <p style={{ fontSize: '12.5px', color: '#B42318', fontWeight: 700 }}>{formError}</p>}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button type="button" className="ka-btn ka-btn-outline" onClick={() => setFormOpen(null)}>Cancelar</button>
              <button type="submit" className="ka-btn ka-btn-teal" disabled={submitting}>
                {submitting ? 'A publicar...' : 'Publicar Documento'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* SUBTAB 1: ENCOMENDAS */}
      {effectiveSubTab === 'parcels' && (
        <section className="ka-card">
          <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div className="ka-card-title">
                {isResident ? 'Minhas Encomendas na Portaria' : 'Registo de Encomendas & Levantamento por PIN'}
              </div>
              <div className="ka-card-sub">
                {isResident
                  ? 'Apresente o código PIN de 6 dígitos (ou o QR do PIN) na guarita para levantar a sua entrega.'
                  : 'Valide o código PIN do morador ao confirmar a entrega (Hora de Angola • WAT).'}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <select
                className="ka-select"
                style={{ height: '34px', fontSize: '12.5px' }}
                value={parcelStatusFilter}
                onChange={(e) => {
                  setParcelStatusFilter(e.target.value);
                  parcelPagination.setPage(1);
                }}
                aria-label="Filtrar encomendas por estado"
              >
                <option value="all">Todas ({residentScopedParcels.length})</option>
                <option value="waiting">Por levantar ({waitingParcels})</option>
                <option value="delivered">Entregues ({residentScopedParcels.length - waitingParcels})</option>
              </select>
              {!isResident && (
                <button
                  type="button"
                  className="ka-btn ka-btn-sm ka-btn-outline"
                  style={{ height: '34px' }}
                  onClick={handleExportParcelsExcel}
                >
                  <FileSpreadsheet size={14} /> Excel
                </button>
              )}
            </div>
          </div>

          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Fracção &amp; Destinatário</th>
                  <th>Encomenda / Transportadora</th>
                  <th>Recepção (WAT)</th>
                  <th>Código PIN</th>
                  <th>Estado</th>
                  {!isResident && <th>Ação</th>}
                </tr>
              </thead>
              <tbody>
                {parcelPagination.paginatedItems.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="ka-cell-main">{p.recipientName}</div>
                      <div className="ka-cell-sub">{p.unit}</div>
                    </td>
                    <td>
                      <div className="ka-cell-main" style={{ fontSize: '13px' }}>{p.description}</div>
                      <div className="ka-cell-sub">{p.carrier}</div>
                    </td>
                    <td>
                      <div className="ka-cell-main ka-tabular" style={{ fontSize: '12.5px' }}>
                        {p.createdAt ? formatAngolaDateTime(p.createdAt) : '—'}
                      </div>
                      <div className="ka-cell-sub">Por: {p.receivedBy || 'Portaria'}</div>
                    </td>
                    <td>
                      {isResident ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span className="ka-badge ka-badge-teal ka-tabular" style={{ fontSize: '13.5px' }}>
                            {p.pickupCode}
                          </span>
                          {p.status !== 'Entregue' && (
                            <>
                              <button
                                type="button"
                                className="ka-btn ka-btn-sm ka-btn-outline"
                                style={{ padding: '4px 7px', height: '26px' }}
                                onClick={() => handleCopyPin(p)}
                                title="Copiar código PIN"
                                aria-label={`Copiar PIN ${p.pickupCode}`}
                              >
                                <Copy size={12} />
                              </button>
                              <button
                                type="button"
                                className="ka-btn ka-btn-sm ka-btn-outline"
                                style={{ padding: '4px 7px', height: '26px' }}
                                onClick={() => setQrParcel(p)}
                                title="Mostrar QR do PIN para a guarita"
                                aria-label={`Mostrar QR do PIN ${p.pickupCode}`}
                              >
                                <QrCode size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      ) : (
                        <span className="ka-badge ka-badge-teal ka-tabular">
                          {p.status === 'Entregue' ? 'Validado' : '••••••'}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`ka-badge ${p.status === 'Entregue' ? 'ka-badge-ok' : 'ka-badge-warn'}`}>
                        {p.status}
                      </span>
                      {p.status === 'Entregue' && p.deliveredAt && (
                        <div className="ka-cell-sub ka-tabular" style={{ marginTop: '2px' }}>
                          {formatAngolaDateTime(p.deliveredAt)} WAT
                        </div>
                      )}
                    </td>
                    {!isResident && (
                      <td>
                        {p.status !== 'Entregue' ? (
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <input
                              className="ka-input ka-tabular"
                              style={{ width: '98px', height: '32px', fontSize: '12px', padding: '0 8px' }}
                              placeholder="PIN 6 díg."
                              maxLength={6}
                              value={pinDrafts[p.id] || ''}
                              onChange={(e) => setPinDrafts((cur) => ({ ...cur, [p.id]: e.target.value }))}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleDeliverParcel(p.id);
                                }
                              }}
                            />
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-teal"
                              onClick={() => handleDeliverParcel(p.id)}
                            >
                              Entregar
                            </button>
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-outline"
                              onClick={() => handleNotifyParcelWhatsApp(p)}
                              title={`Avisar ${p.recipientName} pelo WhatsApp (sem expor PIN)`}
                              aria-label={`Avisar ${p.recipientName} pelo WhatsApp`}
                            >
                              <MessageCircle size={12} />
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#637792', fontWeight: 600 }}>
                            Concluída
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                {filteredParcels.length === 0 && (
                  <tr>
                    <td colSpan={isResident ? 5 : 6} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                      Nenhuma encomenda encontrada para os filtros aplicados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={parcelPagination.page}
            totalPages={parcelPagination.totalPages}
            totalItems={parcelPagination.totalItems}
            startIndex={parcelPagination.startIndex}
            endIndex={parcelPagination.endIndex}
            pageSize={parcelPagination.pageSize}
            pageSizeOptions={parcelPagination.pageSizeOptions}
            itemLabel="encomendas"
            onPageChange={parcelPagination.setPage}
            onPageSizeChange={parcelPagination.setPageSize}
          />
        </section>
      )}

      {/* SUBTAB 2: ASSEMBLEIAS DIGITAIS */}
      {effectiveSubTab === 'assemblies' && !isConcierge && assembliesEnabled && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {filteredAssemblies.map((asm) => {
            const total = Math.max(0, Number(asm.totalVotes || 0));
            const quorumPct = Math.min(100, Math.round((total / quorumUniverse) * 100));
            const optionCounts = (asm.options || []).map((opt) => ({
              opt,
              count: Number(asm.counts?.[opt] || 0),
            }));
            const maxVotes = optionCounts.reduce((m, item) => Math.max(m, item.count), 0);
            const winners =
              asm.status === 'Encerrada' && maxVotes > 0
                ? optionCounts.filter((item) => item.count === maxVotes).map((item) => item.opt)
                : [];

            return (
              <section key={asm.id} className="ka-card">
                <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span className={`ka-badge ${asm.status === 'Aberta' ? 'ka-badge-ok' : 'ka-badge-navy'}`}>
                        {asm.status}
                      </span>
                      <span className="ka-tabular" style={{ fontSize: '12px', color: '#637792', fontWeight: 600 }}>
                        Sessão: {asm.meetingDate} • {pluralize(total, 'voto', 'votos')} • Quórum: {total}/{quorumUniverse} ({quorumPct}%)
                      </span>
                      {winners.length === 1 && (
                        <span className="ka-badge ka-badge-ok">
                          Aprovada: {winners[0]}
                        </span>
                      )}
                      {winners.length > 1 && (
                        <span className="ka-badge ka-badge-warn">
                          Empate: {winners.join(' / ')}
                        </span>
                      )}
                    </div>
                    <h2 className="ka-card-title" style={{ marginTop: '6px', fontSize: '16px' }}>
                      {asm.title}
                    </h2>
                    <div className="ka-card-sub" style={{ marginTop: '4px' }}>
                      {asm.description}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="ka-btn ka-btn-sm ka-btn-outline"
                      onClick={() => printAssemblyMinutes(asm)}
                    >
                      <Printer size={13} /> Resumo de Ata
                    </button>
                    {isManager && asm.status === 'Aberta' && (
                      <button
                        type="button"
                        className="ka-btn ka-btn-sm ka-btn-outline"
                        onClick={() => closeAssembly(asm.id)}
                      >
                        Encerrar Votação
                      </button>
                    )}
                  </div>
                </div>

                <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {optionCounts.map(({ opt, count }) => {
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    const chosen = asm.myVote === opt;
                    const isWinner = winners.length === 1 && winners[0] === opt;
                    return (
                      <div key={opt} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: isWinner ? '#0E8A5F' : '#142B4A' }}>
                            {opt}{' '}
                            {chosen && <span className="ka-badge ka-badge-teal">(O seu voto)</span>}
                            {isWinner && !chosen && <span className="ka-badge ka-badge-ok">• Mais votada</span>}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span className="ka-tabular" style={{ fontSize: '12px', fontWeight: 700, color: '#167C80' }}>
                              {count} ({pct}%)
                            </span>
                            {asm.status === 'Aberta' && !asm.myVote && (
                              <button
                                type="button"
                                className="ka-btn ka-btn-sm ka-btn-teal"
                                onClick={() => voteAssembly(asm.id, opt)}
                              >
                                Votar
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="ka-bar-track">
                          <div className="ka-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                  {asm.myVote && (
                    <div style={{ fontSize: '11.5px', color: '#0E8A5F', fontWeight: 700, marginTop: '4px' }}>
                      O seu voto ({asm.myVote}) foi registado e auditado com segurança.
                    </div>
                  )}
                </div>
              </section>
            );
          })}

          {filteredAssemblies.length === 0 && (
            <section className="ka-card">
              <div className="ka-card-body" style={{ textAlign: 'center', padding: '36px', color: '#637792' }}>
                {q
                  ? 'Nenhuma assembleia encontrada para a pesquisa aplicada.'
                  : 'Nenhuma assembleia digital agendada neste condomínio.'}
              </div>
            </section>
          )}
        </div>
      )}

      {/* SUBTAB 3: DOCUMENTOS & TRANSPARÊNCIA */}
      {effectiveSubTab === 'documents' && (
        <section className="ka-card">
          <div className="ka-card-head" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div className="ka-card-title">Documentos &amp; Transparência do Condomínio</div>
              <div className="ka-card-sub">Regulamento interno, balancetes mensais, atas e contratos ativos.</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <select
                className="ka-select"
                style={{ height: '34px', fontSize: '12.5px' }}
                value={docCategoryFilter}
                onChange={(e) => {
                  setDocCategoryFilter(e.target.value);
                  docPagination.setPage(1);
                }}
                aria-label="Filtrar documentos por categoria"
              >
                <option value="all">Categoria: Todas ({documents.length})</option>
                {DOC_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Categoria</th>
                  <th>Período / Publicação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {docPagination.paginatedItems.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div className="ka-cell-main">{doc.title}</div>
                      {doc.summary && <div className="ka-cell-sub">{doc.summary}</div>}
                    </td>
                    <td>
                      <span className="ka-badge ka-badge-teal">{doc.category}</span>
                    </td>
                    <td>
                      <div className="ka-cell-main ka-tabular" style={{ fontSize: '12.5px' }}>
                        {doc.referencePeriod}
                      </div>
                      {doc.createdAt && (
                        <div className="ka-cell-sub ka-tabular">Publicado: {doc.createdAt}</div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {doc.fileUrl ? (
                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            style={{ textDecoration: 'none' }}
                          >
                            <ExternalLink size={13} />
                            Abrir
                          </a>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#637792' }}>Registo interno</span>
                        )}
                        {isManager && (
                          <button
                            type="button"
                            className="ka-btn ka-btn-sm ka-btn-outline"
                            style={{ color: '#B42318', borderColor: '#F6C2BE' }}
                            onClick={() => {
                              setDeleteErr('');
                              setDeleteTargetDoc(doc);
                            }}
                            aria-label={`Remover ${doc.title}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredDocs.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                      Nenhum documento encontrado para os filtros aplicados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={docPagination.page}
            totalPages={docPagination.totalPages}
            totalItems={docPagination.totalItems}
            startIndex={docPagination.startIndex}
            endIndex={docPagination.endIndex}
            pageSize={docPagination.pageSize}
            pageSizeOptions={docPagination.pageSizeOptions}
            itemLabel="documentos"
            onPageChange={docPagination.setPage}
            onPageSizeChange={docPagination.setPageSize}
          />
        </section>
      )}

      {/* Modal de QR Code do PIN da Encomenda (Morador -> Guarita) */}
      {qrParcel && (
        <div
          className="ka-modal-backdrop"
          onClick={() => setQrParcel(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`QR Code de levantamento ${qrParcel.pickupCode}`}
        >
          <div className="ka-modal" style={{ maxWidth: '380px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div>
                <h3>Levantar Encomenda — PIN {qrParcel.pickupCode}</h3>
                <div style={{ fontSize: '12px', color: '#637792', marginTop: '2px' }}>
                  {qrParcel.description} • {qrParcel.carrier}
                </div>
              </div>
              <button type="button" className="ka-modal-close" onClick={() => setQrParcel(null)} aria-label="Fechar">
                <X size={16} />
              </button>
            </div>
            <div
              className="ka-modal-body"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}
            >
              <div
                style={{
                  background: '#FFFFFF',
                  padding: '14px',
                  borderRadius: '14px',
                  border: '1px solid #DCE5EE',
                  boxShadow: '0 8px 24px rgba(20, 43, 74, 0.08)',
                }}
              >
                <KondoQrCode value={qrParcel.pickupCode} size={210} quietZone={4} />
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '11.5px', color: '#637792', fontWeight: 700, textTransform: 'uppercase' }}>
                  Código PIN de Levantamento
                </div>
                <div className="ka-tabular" style={{ fontSize: '26px', fontWeight: 800, color: '#142B4A', letterSpacing: '0.12em' }}>
                  {qrParcel.pickupCode}
                </div>
                <div style={{ fontSize: '12px', color: '#536379', marginTop: '4px' }}>
                  {qrParcel.unit} • Recebida por {qrParcel.receivedBy || 'Portaria'}
                </div>
              </div>
              <button
                type="button"
                className="ka-btn ka-btn-teal"
                style={{ width: '100%' }}
                onClick={() => handleCopyPin(qrParcel)}
              >
                <Copy size={15} /> Copiar Código PIN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal oficial de confirmação de eliminação de documento */}
      <ConfirmDeleteModal
        open={Boolean(deleteTargetDoc)}
        title="Remover Documento"
        subject={deleteTargetDoc ? `${deleteTargetDoc.title} (${deleteTargetDoc.category})` : ''}
        description="Este documento deixará de estar visível na área de Transparência para todos os moradores e síndicos deste condomínio."
        rules={[
          'A remoção fica registada no histórico de auditoria (audit_logs).',
          'Se o ficheiro estiver alojado externamente, apenas a ligação no KONDO é removida.',
        ]}
        errorMsg={deleteErr}
        submitting={deletingDoc}
        confirmLabel="Remover Documento"
        onCancel={() => {
          if (!deletingDoc) {
            setDeleteTargetDoc(null);
            setDeleteErr('');
          }
        }}
        onConfirm={handleConfirmDeleteDoc}
      />
    </>
  );
}
