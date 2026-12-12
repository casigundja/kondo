import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, MapPin, MessageCircle, Phone, Send, Star, X } from 'lucide-react';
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

export function ServicesView({ searchQuery }) {
  const { activeCondo, providers, requestProviderOrder } = useKondoStore();
  const [catFilter, setCatFilter] = useState('Todos');

  const [selectedProvider, setSelectedProvider] = useState(null);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState('Média');
  const [preferredDate, setPreferredDate] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);

  useEffect(() => {
    if (!selectedProvider) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) setSelectedProvider(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProvider, submitting]);

  const categories = useMemo(
    () => ['Todos', ...Array.from(new Set(providers.map((p) => p.category)))],
    [providers]
  );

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

  const handleSubmit = async (e) => {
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
        {filtered.map((p) => (
          <article key={p.id} className="ka-card ka-card-interactive">
            <div className="ka-card-head">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className="ka-badge ka-badge-teal">{p.category}</span>
                  {p.verified && (
                    <span className="ka-badge ka-badge-ok">Verificado</span>
                  )}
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
                }}
              >
                {p.priceHint}
              </div>

              <button
                type="button"
                className="ka-btn ka-btn-teal"
                style={{ marginTop: 'auto', width: '100%' }}
                onClick={() => openOrderModal(p)}
              >
                <Send size={14} /> Solicitar Serviço para o Condomínio
              </button>
            </div>
          </article>
        ))}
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
              <form className="ka-modal-form" onSubmit={handleSubmit}>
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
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

                <div className="ka-modal-actions">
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
                      Já pode acompanhar o estado em <strong>KONDO Síndico → Ordens de Manutenção</strong> e enviar agora a mensagem pronta ao fornecedor.
                    </div>
                  </div>
                </div>

                <div className="ka-modal-actions" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="ka-btn ka-btn-outline"
                    onClick={() => setSelectedProvider(null)}
                  >
                    Fechar
                  </button>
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
    </>
  );
}
