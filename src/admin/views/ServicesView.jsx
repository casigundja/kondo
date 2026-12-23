import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { KpiCard } from '../components/KpiCard';
import { useKondoStore } from '../store/useKondoStore';

function buildWhatsAppUrl(provider, condo, details, ticketId) {
  const digits = String(provider?.phone || '').replace(/\D+/g, '');
  if (!digits) return '';
  const lines = [
    `Olá, ${provider.name}!`,
    `Solicitação de serviço via plataforma *KONDO* (${condo?.name || 'Condomínio'}).`,
    '',
    `• Serviço/Categoria: ${provider.category}`,
    `• Descrição: ${details.description}`,
    `• Local: ${details.location || condo?.name || 'Área comum'}`,
    `• Urgência: ${details.priority}`,
    details.preferredDate ? `• Data preferencial: ${details.preferredDate}` : null,
    ticketId ? `• Código da ordem: ${String(ticketId).slice(0, 8).toUpperCase()}` : null,
    '',
    'Aguardamos confirmação de disponibilidade e orçamento. Obrigado!',
  ].filter(Boolean);
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

const EMPTY_PROVIDER_FORM = {
  name: '',
  category: 'Energia & Geradores',
  city: 'Luanda',
  responseSla: '4 horas',
  phone: '+244 ',
  priceHint: 'Sob orçamento',
  rating: '4.8',
  verified: true,
};

export function ServicesView({ searchQuery, onNavigate }) {
  const {
    activeRole,
    activeCondo,
    providers,
    tickets = [],
    requestProviderOrder,
    createServiceProvider,
    updateServiceProvider,
    deleteServiceProvider,
  } = useKondoStore();
  const [catFilter, setCatFilter] = useState('Todos');
  const canManageCatalog = activeRole === 'SUPER_ADMIN' || activeRole === 'TENANT_ADMIN';
  const canEditProvider = (provider) =>
    activeRole === 'SUPER_ADMIN' || (activeRole === 'TENANT_ADMIN' && !provider.isGlobal);

  // Solicitação de serviço
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState('Média');
  const [preferredDate, setPreferredDate] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  // Criação / Edição de fornecedor
  const [providerModalMode, setProviderModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingProvider, setEditingProvider] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_PROVIDER_FORM);
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  // Remoção de fornecedor
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteErr, setDeleteErr] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!selectedProvider && !providerModalMode) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (providerModalMode && !editSaving) {
        setProviderModalMode(null);
        setEditingProvider(null);
      } else if (selectedProvider && !submitting) {
        setSelectedProvider(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProvider, submitting, providerModalMode, editSaving]);

  const categories = useMemo(
    () => ['Todos', ...Array.from(new Set(providers.map((p) => p.category)))],
    [providers]
  );

  const ordersCountByProvider = useMemo(() => {
    const map = new Map();
    tickets.forEach((t) => {
      const key = String(t.assignee || '').trim().toLowerCase();
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [tickets]);

  const stats = useMemo(() => {
    const verified = providers.filter((p) => p.verified).length;
    const providerNames = new Set(providers.map((p) => String(p.name || '').trim().toLowerCase()));
    const ordersFromServices = tickets.filter((t) =>
      providerNames.has(String(t.assignee || '').trim().toLowerCase())
    ).length;
    return {
      total: providers.length,
      verified,
      categories: Math.max(0, categories.length - 1),
      ordersFromServices,
    };
  }, [providers, categories, tickets]);

  const filtered = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return providers.filter((p) => {
      if (catFilter !== 'Todos' && p.category !== catFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q)
      );
    });
  }, [providers, catFilter, searchQuery]);

  const openOrderModal = (provider) => {
    setSelectedProvider(provider);
    setDescription('');
    setLocation(activeCondo?.name || '');
    setPriority('Média');
    setPreferredDate(new Date().toISOString().slice(0, 10));
    setErrorMsg('');
    setCreatedTicket(null);
  };

  const openCreateModal = () => {
    setEditingProvider(null);
    setEditForm({ ...EMPTY_PROVIDER_FORM });
    setEditError('');
    setProviderModalMode('create');
  };

  const openEditModal = (provider) => {
    setEditingProvider(provider);
    setEditForm({
      name: provider.name || '',
      category: provider.category || '',
      city: provider.city || '',
      responseSla: provider.responseSla || '',
      phone: provider.phone || '',
      priceHint: provider.priceHint || '',
      rating: String(provider.rating ?? '4.8'),
      verified: Boolean(provider.verified),
    });
    setEditError('');
    setProviderModalMode('edit');
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (!selectedProvider) return;
    if (!description.trim()) {
      setErrorMsg('Descreva brevemente o serviço ou problema pretendido.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    const res = await requestProviderOrder(selectedProvider, {
      description: description.trim(),
      location: location.trim(),
      priority,
      preferredDate,
    });
    setSubmitting(false);
    if (!res?.ok) {
      setErrorMsg(res?.error || 'Não foi possível registar o pedido.');
      return;
    }
    setCreatedTicket(res.ticket);
  };

  const handleSaveProvider = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim() || !editForm.category.trim() || !editForm.phone.trim()) {
      setEditError('Nome, categoria e telefone são obrigatórios.');
      return;
    }
    setEditError('');
    setEditSaving(true);
    const payload = {
      ...editForm,
      rating: Number(editForm.rating) || 4.8,
    };
    const res =
      providerModalMode === 'create'
        ? await createServiceProvider(payload)
        : await updateServiceProvider(editingProvider.id, payload);
    setEditSaving(false);
    if (!res?.ok) {
      setEditError(res?.error || 'Não foi possível guardar o fornecedor.');
      return;
    }
    setProviderModalMode(null);
    setEditingProvider(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteErr('');
    const res = await deleteServiceProvider(deleteTarget.id);
    setDeleting(false);
    if (!res?.ok) {
      setDeleteErr(res?.error || 'Não foi possível remover o fornecedor.');
      return;
    }
    setDeleteTarget(null);
  };

  const waUrl = selectedProvider && createdTicket
    ? buildWhatsAppUrl(
        selectedProvider,
        activeCondo,
        { description: description.trim(), location: location.trim(), priority, preferredDate },
        createdTicket.id
      )
    : '';

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>KONDO Services — Serviços &amp; Fornecedores</h1>
          <p>
            Parceiros homologados em Angola prontos para atender <strong>{activeCondo.name}</strong> com ordens integradas ao{' '}
            <strong>KONDO Síndico</strong> e envio rápido por WhatsApp.
          </p>
        </div>
        <div className="ka-actions-row">
          {onNavigate && (
            <button type="button" className="ka-btn ka-btn-outline" onClick={() => onNavigate('operations')}>
              Acompanhar Pedidos
              <ArrowUpRight size={15} />
            </button>
          )}
          {canManageCatalog && (
            <button type="button" className="ka-btn ka-btn-teal" onClick={openCreateModal}>
              <Plus size={15} />
              Novo Fornecedor
            </button>
          )}
        </div>
      </div>

      {/* 4 Standardized Executive KPI Cards */}
      <div className="ka-kpi-grid">
        <KpiCard
          label="Parceiros Ativos"
          value={stats.total}
          icon={<Briefcase />}
          tone="navy"
          meta="Catálogo homologado em Angola"
        />
        <KpiCard
          label="Verificados"
          value={`${stats.verified}/${stats.total}`}
          icon={<ShieldCheck />}
          tone="teal"
          badge={stats.total > 0 ? `${Math.round((stats.verified / stats.total) * 100)}%` : '0%'}
          badgeTone="ok"
          meta="Parceiros com selo KONDO"
        />
        <KpiCard
          label="Especialidades"
          value={stats.categories}
          icon={<Layers />}
          tone="mint"
          meta="Áreas técnicas disponíveis"
        />
        <KpiCard
          label="Ordens via Services"
          value={stats.ordersFromServices}
          icon={<Wrench />}
          tone="ok"
          meta={`Registadas em ${activeCondo.name}`}
        />
      </div>

      <div className="ka-filter-bar">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`ka-btn ka-btn-sm ${catFilter === cat ? 'ka-btn-navy' : 'ka-btn-outline'}`}
            onClick={() => setCatFilter(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="ka-grid-3">
        {filtered.map((p) => {
          const orderCount = ordersCountByProvider.get(String(p.name || '').trim().toLowerCase()) || 0;
          return (
            <article key={p.id} className="ka-card ka-card-interactive">
              <div className="ka-card-head">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="ka-badge ka-badge-teal">{p.category}</span>
                    {p.verified && <span className="ka-badge ka-badge-ok">Verificado</span>}
                  </div>
                  <h2 className="ka-card-title" style={{ marginTop: '8px', fontSize: '16px' }}>
                    {p.name}
                  </h2>
                </div>
                <span
                  className="ka-tabular"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '13px',
                    fontWeight: 800,
                    color: '#142B4A',
                  }}
                >
                  <Star size={14} fill="#42B8A5" color="#42B8A5" />
                  {p.rating}
                </span>
              </div>

              <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                <div style={{ fontSize: '12.5px', color: '#424F60', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={13} color="#167C80" /> {p.city}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={13} color="#167C80" /> SLA médio de resposta: <strong>{p.responseSla}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Phone size={13} color="#167C80" /> {p.phone}
                  </span>
                </div>

                <div
                  style={{
                    background: '#F4F7FA',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: '#142B4A',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>{p.priceHint}</span>
                  {orderCount > 0 && (
                    <span className="ka-badge ka-badge-navy" style={{ fontSize: '11.5px' }}>
                      {orderCount} {orderCount === 1 ? 'ordem' : 'ordens'}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '6px', marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="ka-btn ka-btn-teal"
                    style={{ flex: 1 }}
                    onClick={() => openOrderModal(p)}
                  >
                    <Send size={14} /> Solicitar Serviço
                  </button>
                  {canEditProvider(p) && (
                    <>
                      <button
                        type="button"
                        className="ka-btn ka-btn-outline"
                        onClick={() => openEditModal(p)}
                        aria-label={`Editar ${p.name}`}
                        title="Editar fornecedor"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="ka-btn ka-btn-danger-outline"
                        onClick={() => {
                          setDeleteErr('');
                          setDeleteTarget(p);
                        }}
                        aria-label={`Remover ${p.name}`}
                        title="Remover fornecedor"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && (
          <section className="ka-card" style={{ gridColumn: '1 / -1' }}>
            <div className="ka-card-body" style={{ textAlign: 'center', padding: '28px', color: '#637792' }}>
              Nenhum fornecedor encontrado para o filtro aplicado.
            </div>
          </section>
        )}
      </div>

      {/* Modal de Solicitação de Serviço + Envio rápido por WhatsApp */}
      {selectedProvider && (
        <div
          className="ka-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Solicitar serviço a ${selectedProvider.name}`}
          onClick={() => {
            if (!submitting) setSelectedProvider(null);
          }}
        >
          <div className="ka-modal" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#142B4A' }}>
                  {createdTicket ? 'Pedido Registado com Sucesso' : `Solicitar Serviço — ${selectedProvider.name}`}
                </h2>
                <div style={{ fontSize: '12px', color: '#536379', marginTop: '2px' }}>
                  {selectedProvider.category} • {selectedProvider.phone} • SLA: {selectedProvider.responseSla}
                </div>
              </div>
              <button
                type="button"
                className="ka-modal-close"
                onClick={() => setSelectedProvider(null)}
                disabled={submitting}
                aria-label="Fechar janela"
              >
                <X size={17} />
              </button>
            </div>

            {!createdTicket ? (
              <form className="ka-modal-form" onSubmit={handleSubmitOrder}>
                <div className="ka-field">
                  <label>Descrição do serviço ou problema *</label>
                  <textarea
                    className="ka-input"
                    rows={3}
                    style={{ height: 'auto', paddingTop: '10px' }}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ex.: Revisão urgente do gerador principal e troca de filtro."
                    required
                  />
                </div>

                <div className="ka-form-grid">
                  <div className="ka-field">
                    <label>Local no condomínio</label>
                    <input
                      className="ka-input"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Ex.: Casa das Máquinas • Bloco A"
                    />
                  </div>
                  <div className="ka-field">
                    <label>Urgência</label>
                    <select className="ka-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                      <option value="Alta">Alta</option>
                      <option value="Média">Média</option>
                      <option value="Baixa">Baixa</option>
                    </select>
                  </div>
                </div>

                <div className="ka-field">
                  <label>Data preferencial</label>
                  <input
                    type="date"
                    className="ka-input"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                  />
                </div>

                {errorMsg && (
                  <p style={{ fontSize: '12.5px', color: '#B42318', fontWeight: 700, margin: 0 }}>{errorMsg}</p>
                )}

                <div className="ka-modal-foot">
                  <button
                    type="button"
                    className="ka-btn ka-btn-outline"
                    onClick={() => setSelectedProvider(null)}
                    disabled={submitting}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="ka-btn ka-btn-teal" disabled={submitting}>
                    <Send size={14} />
                    {submitting ? 'A registar...' : 'Registar Pedido'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="ka-modal-form" style={{ gap: '14px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: '#EDF9F6',
                    border: '1px solid #B7E8DC',
                    color: '#142B4A',
                    fontSize: '13px',
                  }}
                >
                  <CheckCircle2 size={18} color="#0E8A5F" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong>Ordem gravada em Manutenções (Cloudflare D1).</strong>
                    <div style={{ fontSize: '12px', color: '#425971', marginTop: '3px' }}>
                      Acompanhe e avance o estado (<strong>Aberta → Em andamento → Concluída</strong>) em{' '}
                      <strong>KONDO Síndico → Ordens de Manutenção</strong>.
                    </div>
                  </div>
                </div>

                <div className="ka-modal-foot" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  {onNavigate ? (
                    <button
                      type="button"
                      className="ka-btn ka-btn-outline"
                      onClick={() => {
                        setSelectedProvider(null);
                        onNavigate('operations');
                      }}
                    >
                      Ver em Manutenções
                      <ArrowUpRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ka-btn ka-btn-outline"
                      onClick={() => setSelectedProvider(null)}
                    >
                      Fechar
                    </button>
                  )}
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ka-btn ka-btn-teal"
                      style={{ textDecoration: 'none' }}
                    >
                      <MessageCircle size={15} />
                      Enviar pelo WhatsApp
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Criação / Edição de Fornecedor */}
      {providerModalMode && (
        <div
          className="ka-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={providerModalMode === 'create' ? 'Novo Fornecedor' : `Editar fornecedor ${editingProvider?.name}`}
          onClick={() => {
            if (!editSaving) {
              setProviderModalMode(null);
              setEditingProvider(null);
            }
          }}
        >
          <div className="ka-modal" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="ka-modal-head">
              <div>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#142B4A' }}>
                  {providerModalMode === 'create' ? 'Novo Fornecedor — KONDO Services' : 'Editar Fornecedor'}
                </h2>
                <div style={{ fontSize: '12px', color: '#536379', marginTop: '2px' }}>
                  Gravado no Cloudflare D1 e registado em Auditoria.
                </div>
              </div>
              <button
                type="button"
                className="ka-modal-close"
                onClick={() => {
                  setProviderModalMode(null);
                  setEditingProvider(null);
                }}
                disabled={editSaving}
                aria-label="Fechar janela"
              >
                <X size={17} />
              </button>
            </div>

            <form className="ka-modal-form" onSubmit={handleSaveProvider}>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Nome do fornecedor *</label>
                  <input
                    className="ka-input"
                    value={editForm.name}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Ex.: ElectroLuanda Assistência"
                    required
                  />
                </div>
                <div className="ka-field">
                  <label>Categoria *</label>
                  <input
                    className="ka-input"
                    value={editForm.category}
                    onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                    placeholder="Ex.: Elevadores, Energia, Segurança"
                    required
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Telefone (WhatsApp) *</label>
                  <input
                    className="ka-input"
                    value={editForm.phone}
                    onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+244 9XX XXX XXX"
                    required
                  />
                </div>
                <div className="ka-field">
                  <label>Cidade / Zona</label>
                  <input
                    className="ka-input"
                    value={editForm.city}
                    onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>SLA de resposta</label>
                  <input
                    className="ka-input"
                    value={editForm.responseSla}
                    onChange={(e) => setEditForm((f) => ({ ...f, responseSla: e.target.value }))}
                    placeholder="Ex.: 2 horas"
                  />
                </div>
                <div className="ka-field">
                  <label>Indicação de preço</label>
                  <input
                    className="ka-input"
                    value={editForm.priceHint}
                    onChange={(e) => setEditForm((f) => ({ ...f, priceHint: e.target.value }))}
                    placeholder="Ex.: A partir de 35.000 Kz"
                  />
                </div>
                <div className="ka-field">
                  <label>Nota (1-5)</label>
                  <input
                    className="ka-input ka-tabular"
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={editForm.rating}
                    onChange={(e) => setEditForm((f) => ({ ...f, rating: e.target.value }))}
                  />
                </div>
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, color: '#142B4A', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={editForm.verified}
                  onChange={(e) => setEditForm((f) => ({ ...f, verified: e.target.checked }))}
                />
                Parceiro verificado / homologado
              </label>

              {editError && (
                <p style={{ fontSize: '12.5px', color: '#B42318', fontWeight: 700, margin: 0 }}>{editError}</p>
              )}

              <div className="ka-modal-foot">
                <button
                  type="button"
                  className="ka-btn ka-btn-outline"
                  onClick={() => {
                    setProviderModalMode(null);
                    setEditingProvider(null);
                  }}
                  disabled={editSaving}
                >
                  Cancelar
                </button>
                <button type="submit" className="ka-btn ka-btn-teal" disabled={editSaving}>
                  {editSaving
                    ? 'A guardar...'
                    : providerModalMode === 'create'
                    ? 'Adicionar Fornecedor'
                    : 'Guardar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmação de remoção de fornecedor */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Remover Fornecedor"
        subject={deleteTarget ? `${deleteTarget.name} (${deleteTarget.category})` : ''}
        description="Este fornecedor será removido do catálogo KONDO Services. As ordens de manutenção já registadas em KONDO Síndico serão preservadas no histórico."
        rules={[
          'Remoção auditada em audit_logs no Cloudflare D1.',
          'Pode voltar a cadastrar o fornecedor a qualquer momento.',
        ]}
        errorMsg={deleteErr}
        submitting={deleting}
        confirmLabel="Remover Fornecedor"
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteErr('');
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
