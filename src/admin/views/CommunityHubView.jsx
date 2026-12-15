import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Package,
  Plus,
  Trash2,
  Vote,
  X,
} from 'lucide-react';
import { KpiCard } from '../components/KpiCard';
import { Pagination } from '../components/Pagination';
import { usePagination } from '../hooks/usePagination';
import { useKondoStore } from '../store/useKondoStore';

const DOC_CATEGORIES = ['Regulamento', 'Balancete', 'Ata', 'Contrato', 'Manual'];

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
  } = useKondoStore();

  const isManager = activeRole === 'TENANT_ADMIN' || activeRole === 'CONDO_MANAGER';
  const isConcierge = activeRole === 'STAFF_CONCIERGE';
  const isResident = activeRole === 'RESIDENT_OWNER';

  const [subTab, setSubTab] = useState(isConcierge ? 'parcels' : 'parcels');
  const [formOpen, setFormOpen] = useState(null); // 'parcel' | 'assembly' | 'document' | null
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Parcel form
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

  const filteredParcels = useMemo(() => {
    const base = isResident && activeResident
      ? parcels.filter((p) => p.unit === activeResident.unit || p.resident_id === activeResident.id)
      : parcels;
    if (!q) return base;
    return base.filter(
      (p) =>
        String(p.unit || '').toLowerCase().includes(q) ||
        String(p.recipientName || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q) ||
        String(p.carrier || '').toLowerCase().includes(q)
    );
  }, [parcels, isResident, activeResident, q]);

  const filteredDocs = useMemo(() => {
    if (!q) return documents;
    return documents.filter(
      (d) =>
        String(d.title || '').toLowerCase().includes(q) ||
        String(d.category || '').toLowerCase().includes(q) ||
        String(d.summary || '').toLowerCase().includes(q)
    );
  }, [documents, q]);

  const parcelPagination = usePagination(filteredParcels, { defaultPageSize: 8, pageSizeOptions: [5, 8, 15, 30] });
  const docPagination = usePagination(filteredDocs, { defaultPageSize: 8, pageSizeOptions: [5, 8, 15, 30] });

  const waitingParcels = filteredParcels.filter((p) => p.status !== 'Entregue').length;
  const openAssemblies = assemblies.filter((a) => a.status === 'Aberta').length;
  const totalVotesCast = assemblies.reduce((sum, a) => sum + Number(a.totalVotes || 0), 0);

  const handleSubmitParcel = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!parcelUnit.trim() || !parcelRecipient.trim() || !parcelDesc.trim()) {
      setFormError('Preencha fracção, destinatário e descrição da encomenda.');
      return;
    }
    setSubmitting(true);
    const res = await addParcel({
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

  const handleResidentSelect = (resId) => {
    const match = residents.find((r) => r.id === resId);
    if (match) {
      setParcelUnit(match.unit);
      setParcelRecipient(match.name);
    }
  };

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>Encomendas, Assembleias &amp; Documentos — {activeCondo?.name}</h1>
          <p>
            Entregas com código PIN na portaria, votações auditáveis em assembleia digital e transparência documental.
          </p>
        </div>
        <div className="ka-actions-row">
          {(isManager || isConcierge) && (
            <button
              type="button"
              className="ka-btn ka-btn-teal"
              onClick={() => {
                setFormError('');
                setSubTab('parcels');
                setFormOpen('parcel');
              }}
            >
              <Plus size={15} />
              Registar Encomenda
            </button>
          )}
          {isManager && (
            <button
              type="button"
              className="ka-btn ka-btn-outline"
              onClick={() => {
                setFormError('');
                setSubTab('assemblies');
                setFormOpen('assembly');
              }}
            >
              <Vote size={15} />
              Nova Assembleia
            </button>
          )}
          {isManager && (
            <button
              type="button"
              className="ka-btn ka-btn-outline"
              onClick={() => {
                setFormError('');
                setSubTab('documents');
                setFormOpen('document');
              }}
            >
              <FileText size={15} />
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
        />
        <KpiCard
          label="Total de Encomendas"
          value={filteredParcels.length}
          icon={<CheckCircle2 />}
          tone="teal"
          meta="Registo auditado na portaria"
        />
        {!isConcierge && (
          <KpiCard
            label="Assembleias Abertas"
            value={openAssemblies}
            icon={<Vote />}
            tone="mint"
            meta={`${totalVotesCast} voto(s) registado(s)`}
          />
        )}
        <KpiCard
          label="Documentos Publicados"
          value={documents.length}
          icon={<FileText />}
          tone="navy"
          meta="Regulamentos, atas e balancetes"
        />
      </div>

      {/* Sub-navigation tabs */}
      <div className="ka-tabs" role="tablist" style={{ marginBottom: '16px' }}>
        <button
          type="button"
          className={`ka-tab${subTab === 'parcels' ? ' active' : ''}`}
          onClick={() => setSubTab('parcels')}
        >
          Encomendas ({filteredParcels.length})
        </button>
        {!isConcierge && (
          <button
            type="button"
            className={`ka-tab${subTab === 'assemblies' ? ' active' : ''}`}
            onClick={() => setSubTab('assemblies')}
          >
            Assembleias ({assemblies.length})
          </button>
        )}
        <button
          type="button"
          className={`ka-tab${subTab === 'documents' ? ' active' : ''}`}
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
                <label>Selecionar morador (opcional — preenche automaticamente)</label>
                <select className="ka-select" defaultValue="" onChange={(e) => handleResidentSelect(e.target.value)}>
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
                <input className="ka-input" value={parcelUnit} onChange={(e) => setParcelUnit(e.target.value)} placeholder="Ex.: Bloco A • Apt 204" required />
              </div>
              <div className="ka-field">
                <label>Destinatário *</label>
                <input className="ka-input" value={parcelRecipient} onChange={(e) => setParcelRecipient(e.target.value)} placeholder="Nome do morador" required />
              </div>
              <div className="ka-field">
                <label>Transportadora</label>
                <input className="ka-input" value={parcelCarrier} onChange={(e) => setParcelCarrier(e.target.value)} placeholder="DHL, Correios, Tupuca..." />
              </div>
            </div>
            <div className="ka-field">
              <label>Descrição da encomenda *</label>
              <input className="ka-input" value={parcelDesc} onChange={(e) => setParcelDesc(e.target.value)} placeholder="Ex.: Caixa média castanha com documento registado" required />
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
      {subTab === 'parcels' && (
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">
                {isResident ? 'Minhas Encomendas na Portaria' : 'Registo de Encomendas & Levantamento por PIN'}
              </div>
              <div className="ka-card-sub">
                {isResident
                  ? 'Apresente o código PIN de 6 dígitos na guarita para levantar a sua entrega.'
                  : 'Valide o código PIN do morador ao confirmar a entrega.'}
              </div>
            </div>
            <span className="ka-badge ka-badge-navy">{filteredParcels.length} encomendas</span>
          </div>

          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Fracção &amp; Destinatário</th>
                  <th>Encomenda / Transportadora</th>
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
                      <span className="ka-badge ka-badge-teal ka-tabular">
                        {isResident ? p.pickupCode : '••••••'}
                      </span>
                    </td>
                    <td>
                      <span className={`ka-badge ${p.status === 'Entregue' ? 'ka-badge-ok' : 'ka-badge-warn'}`}>
                        {p.status}
                      </span>
                    </td>
                    {!isResident && (
                      <td>
                        {p.status !== 'Entregue' ? (
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <input
                              className="ka-input ka-tabular"
                              style={{ width: '92px', height: '32px', fontSize: '12px', padding: '0 8px' }}
                              placeholder="PIN do morador"
                              value={pinDrafts[p.id] || ''}
                              onChange={(e) => setPinDrafts((cur) => ({ ...cur, [p.id]: e.target.value }))}
                            />
                            <button
                              type="button"
                              className="ka-btn ka-btn-sm ka-btn-teal"
                              onClick={() => deliverParcel(p.id, pinDrafts[p.id] || '')}
                            >
                              Entregar
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#637792' }}>
                            Entregue {p.deliveredAt ? `(${p.deliveredAt})` : ''}
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                {filteredParcels.length === 0 && (
                  <tr>
                    <td colSpan={isResident ? 4 : 5} style={{ textAlign: 'center', padding: '32px', color: '#637792' }}>
                      Nenhuma encomenda registada neste condomínio.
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
      {subTab === 'assemblies' && !isConcierge && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {assemblies.map((asm) => {
            const total = Math.max(0, Number(asm.totalVotes || 0));
            return (
              <section key={asm.id} className="ka-card">
                <div className="ka-card-head">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span className={`ka-badge ${asm.status === 'Aberta' ? 'ka-badge-ok' : 'ka-badge-navy'}`}>
                        {asm.status}
                      </span>
                      <span style={{ fontSize: '12px', color: '#637792', fontWeight: 600 }}>
                        Sessão: {asm.meetingDate} • {total} voto(s)
                      </span>
                    </div>
                    <h2 className="ka-card-title" style={{ marginTop: '6px', fontSize: '16px' }}>
                      {asm.title}
                    </h2>
                    <div className="ka-card-sub" style={{ marginTop: '4px' }}>
                      {asm.description}
                    </div>
                  </div>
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

                <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(asm.options || []).map((opt) => {
                    const count = Number(asm.counts?.[opt] || 0);
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    const chosen = asm.myVote === opt;
                    return (
                      <div key={opt} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: '#142B4A' }}>
                            {opt} {chosen ? '(O seu voto)' : ''}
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
                </div>
              </section>
            );
          })}

          {assemblies.length === 0 && (
            <section className="ka-card">
              <div className="ka-card-body" style={{ textAlign: 'center', padding: '36px', color: '#637792' }}>
                Nenhuma assembleia digital agendada neste condomínio.
              </div>
            </section>
          )}
        </div>
      )}

      {/* SUBTAB 3: DOCUMENTOS & TRANSPARÊNCIA */}
      {subTab === 'documents' && (
        <section className="ka-card">
          <div className="ka-card-head">
            <div>
              <div className="ka-card-title">Documentos &amp; Transparência do Condomínio</div>
              <div className="ka-card-sub">Regulamento interno, balancetes mensais, atas e contratos ativos.</div>
            </div>
            <span className="ka-badge ka-badge-navy">{filteredDocs.length} documentos</span>
          </div>

          <div className="ka-table-wrap">
            <table className="ka-table">
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Categoria</th>
                  <th>Período</th>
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
                    <td className="ka-tabular" style={{ fontSize: '12.5px', fontWeight: 700, color: '#536379' }}>
                      {doc.referencePeriod}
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
                              if (window.confirm(`Remover o documento "${doc.title}" permanentemente?`)) {
                                deleteDocument(doc.id);
                              }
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
                      Ainda não existem documentos publicados para este condomínio.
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
    </>
  );
}
