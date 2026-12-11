import React, { useMemo, useState } from 'react';
import { BadgeCheck, Clock, MapPin, Phone, Send, Star } from 'lucide-react';
import { useKondoStore } from '../store/useKondoStore';

export function ServicesView({ searchQuery }) {
  const { activeCondo, providers, requestProviderOrder } = useKondoStore();
  const [catFilter, setCatFilter] = useState('Todos');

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

  return (
    <>
      <div className="ka-page-head">
        <div>
          <h1>KONDO Services — Serviços &amp; Fornecedores</h1>
          <p>
            Parceiros homologados em Angola prontos para atender <strong>{activeCondo.name}</strong> com ordens integradas ao{' '}
            <strong>KONDO Síndico</strong>.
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
                    <span className="ka-badge ka-badge-ok">
                      <BadgeCheck size={12} /> Verificado
                    </span>
                  )}
                </div>
                <h2 className="ka-card-title" style={{ marginTop: '8px', fontSize: '16px' }}>
                  {p.name}
                </h2>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontWeight: 800,
                  fontSize: '13px',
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
                onClick={() => requestProviderOrder(p)}
              >
                <Send size={14} /> Solicitar Serviço para o Condomínio
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
