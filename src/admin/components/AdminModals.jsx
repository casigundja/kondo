import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useKondoStore } from '../store/useKondoStore';

export function AdminModals({ modalType, onClose }) {
  const {
    activeOrg,
    activeCondo,
    activeRole,
    roleConfig,
    activeResident,
    residents,
    addCondominium,
    addResident,
    addInvoice,
    addAccessPass,
    addReservation,
    addTicket,
    addAnnouncement,
  } = useKondoStore();

  const [form, setForm] = useState({});

  if (!modalType) return null;

  const isResident = activeRole === 'RESIDENT_OWNER';

  // Enforce RBAC permission boundary on modal actions
  const modalAllowed =
    (modalType === 'condo' && roleConfig.canCreateCondo) ||
    (modalType === 'resident' && roleConfig.canManageBiometrics) ||
    (modalType === 'invoice' && (activeRole === 'TENANT_ADMIN' || activeRole === 'CONDO_MANAGER')) ||
    (modalType === 'announcement' && roleConfig.canCreateAnnouncement) ||
    modalType === 'access' ||
    modalType === 'reservation' ||
    modalType === 'ticket';

  if (!modalAllowed) return null;

  const set = (k, val) => setForm((cur) => ({ ...cur, [k]: val }));

  const handleClose = () => {
    setForm({});
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (modalType === 'condo') {
      if (!form.name) return;
      addCondominium({
        name: form.name,
        code: form.code || 'KND-04',
        location: form.location || 'Luanda Sul — Angola',
        nif: form.nif || activeOrg.nif,
        totalUnits: form.totalUnits || 80,
        occupiedUnits: form.occupiedUnits || 65,
        monthlyFeeKz: form.monthlyFeeKz || 75000,
        syndicName: form.syndicName || 'Síndico a definir',
        syndicPhone: form.syndicPhone || '+244 923 000 000',
      });
    } else if (modalType === 'resident') {
      if (!form.name || !form.unit) return;
      addResident({
        name: form.name,
        unit: form.unit,
        role: form.role || 'Proprietário',
        bi: form.bi || '006128490LA047',
        phone: form.phone || '+244 923 000 000',
        email: form.email || 'residente@kondo.co.ao',
        vehicle: form.vehicle || 'Sem viatura',
        biometricStatus: form.biometricStatus || 'Pendente',
      });
    } else if (modalType === 'invoice') {
      const selectedRes = residents.find((r) => r.id === form.residentId) || residents[0];
      addInvoice({
        unit: form.unit || selectedRes?.unit || 'Bloco A • Apt 101',
        residentName: form.residentName || selectedRes?.name || 'Condómino',
        description: form.description || 'Quota Ordinária Mensal',
        amountKz: form.amountKz || activeCondo?.monthlyFeeKz || 85000,
        dueDate: form.dueDate || '2026-12-28',
      });
    } else if (modalType === 'access') {
      if (!form.visitorName) return;
      addAccessPass({
        visitorName: form.visitorName,
        documentBi: form.documentBi || '',
        type: form.type || 'Visitante',
        unit: isResident && activeResident ? activeResident.unit : form.unit || residents[0]?.unit || 'Bloco A • Apt 204',
        authorizedBy:
          isResident && activeResident
            ? activeResident.name
            : form.authorizedBy || activeCondo?.syndicName || 'Portaria',
        gate: form.gate || 'Portaria Principal (QR)',
      });
    } else if (modalType === 'reservation') {
      addReservation({
        area: form.area || 'Salão de Festas Principal',
        unit: isResident && activeResident ? activeResident.unit : form.unit || residents[0]?.unit || 'Bloco A • Apt 204',
        residentName:
          isResident && activeResident
            ? activeResident.name
            : form.residentName || residents[0]?.name || 'Morador',
        date: form.date || '2026-12-27',
        slot: form.slot || '14:00 – 21:00',
        feeKz: form.feeKz ?? 25000,
        status: isResident ? 'Pendente' : 'Confirmada',
      });
    } else if (modalType === 'ticket') {
      if (!form.title) return;
      addTicket({
        title: form.title,
        category: form.category || 'Manutenção Predial',
        location:
          isResident && activeResident
            ? form.location || activeResident.unit
            : form.location || 'Áreas Comuns',
        priority: form.priority || 'Média',
        assignee: isResident ? 'Equipa Técnica Interna' : form.assignee || 'Equipa Técnica Interna',
      });
    } else if (modalType === 'announcement') {
      if (!form.title || !form.body) return;
      addAnnouncement({
        title: form.title,
        channel: form.channel || 'KONDO Morador + WhatsApp',
        audience: form.audience || 'Todos os moradores',
        body: form.body,
      });
    }
    handleClose();
  };

  const titles = {
    condo: `Novo Condomínio — ${activeOrg.name}`,
    resident: `Novo Morador / Fracção — ${activeCondo?.name || ''}`,
    invoice: 'Emitir Cobrança via KONDO Pay (Multicaixa)',
    access: 'Gerar Passe QR Temporário (KONDO Access)',
    reservation: 'Nova Reserva de Área Comum',
    ticket: 'Abrir Manutenção / Ocorrência (KONDO Síndico)',
    announcement: 'Enviar Comunicado Oficial',
  };

  return (
    <div className="ka-modal-backdrop" onClick={handleClose}>
      <div className="ka-modal" role="dialog" aria-modal="true" aria-label={titles[modalType]} onClick={(e) => e.stopPropagation()}>
        <div className="ka-modal-head">
          <h2>{titles[modalType]}</h2>
          <button type="button" className="ka-modal-close" onClick={handleClose} aria-label="Fechar modal">
            <X size={18} />
          </button>
        </div>

        <form className="ka-modal-form" onSubmit={handleSubmit}>
          {modalType === 'condo' && (
            <>
              <div className="ka-field">
                <label>Nome do Condomínio *</label>
                <input
                  className="ka-input"
                  required
                  placeholder="Ex.: Condomínio Vereda das Flores"
                  value={form.name || ''}
                  onChange={(e) => set('name', e.target.value)}
                />
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Código Interno</label>
                  <input
                    className="ka-input"
                    placeholder="Ex.: VDF-04"
                    value={form.code || ''}
                    onChange={(e) => set('code', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>NIF do Condomínio</label>
                  <input
                    className="ka-input"
                    placeholder="5417209999"
                    value={form.nif || ''}
                    onChange={(e) => set('nif', e.target.value)}
                  />
                </div>
              </div>
              <div className="ka-field">
                <label>Localização (Angola)</label>
                <input
                  className="ka-input"
                  placeholder="Ex.: Luanda Sul, Angola"
                  value={form.location || ''}
                  onChange={(e) => set('location', e.target.value)}
                />
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Total de Fracções</label>
                  <input
                    className="ka-input"
                    type="number"
                    min="1"
                    placeholder="80"
                    value={form.totalUnits || ''}
                    onChange={(e) => set('totalUnits', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Quota Mensal Padrão (Kz)</label>
                  <input
                    className="ka-input"
                    type="number"
                    min="1000"
                    step="1000"
                    placeholder="85000"
                    value={form.monthlyFeeKz || ''}
                    onChange={(e) => set('monthlyFeeKz', e.target.value)}
                  />
                </div>
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Síndico / Gestor Responsável</label>
                  <input
                    className="ka-input"
                    placeholder="Nome completo"
                    value={form.syndicName || ''}
                    onChange={(e) => set('syndicName', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Telemóvel (+244)</label>
                  <input
                    className="ka-input"
                    placeholder="+244 923 000 000"
                    value={form.syndicPhone || ''}
                    onChange={(e) => set('syndicPhone', e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          {modalType === 'resident' && (
            <>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Nome Completo *</label>
                  <input
                    className="ka-input"
                    required
                    placeholder="Ex.: Helder Mário"
                    value={form.name || ''}
                    onChange={(e) => set('name', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Unidade / Fracção *</label>
                  <input
                    className="ka-input"
                    required
                    placeholder="Ex.: Bloco B • Apt 302"
                    value={form.unit || ''}
                    onChange={(e) => set('unit', e.target.value)}
                  />
                </div>
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Perfil</label>
                  <select className="ka-select" value={form.role || 'Proprietário'} onChange={(e) => set('role', e.target.value)}>
                    <option value="Proprietário">Proprietário</option>
                    <option value="Inquilino">Inquilino</option>
                  </select>
                </div>
                <div className="ka-field">
                  <label>Bilhete de Identidade (BI)</label>
                  <input
                    className="ka-input"
                    placeholder="006128490LA047"
                    value={form.bi || ''}
                    onChange={(e) => set('bi', e.target.value)}
                  />
                </div>
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Telemóvel (+244)</label>
                  <input
                    className="ka-input"
                    placeholder="+244 923 456 789"
                    value={form.phone || ''}
                    onChange={(e) => set('phone', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Matrícula da Viatura</label>
                  <input
                    className="ka-input"
                    placeholder="LD-42-81-JD"
                    value={form.vehicle || ''}
                    onChange={(e) => set('vehicle', e.target.value)}
                  />
                </div>
              </div>
              <div className="ka-field">
                <label>E-mail</label>
                <input
                  className="ka-input"
                  type="email"
                  placeholder="morador@email.co.ao"
                  value={form.email || ''}
                  onChange={(e) => set('email', e.target.value)}
                />
              </div>
            </>
          )}

          {modalType === 'invoice' && (
            <>
              <div className="ka-field">
                <label>Selecionar Morador / Fracção</label>
                <select
                  className="ka-select"
                  value={form.residentId || (residents[0]?.id || '')}
                  onChange={(e) => {
                    const chosen = residents.find((r) => r.id === e.target.value);
                    setForm((cur) => ({
                      ...cur,
                      residentId: e.target.value,
                      unit: chosen?.unit || cur.unit,
                      residentName: chosen?.name || cur.residentName,
                    }));
                  }}
                >
                  {residents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.unit} — {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ka-field">
                <label>Descrição da Cobrança</label>
                <input
                  className="ka-input"
                  placeholder="Quota Ordinária • Janeiro 2027"
                  value={form.description || ''}
                  onChange={(e) => set('description', e.target.value)}
                />
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Montante em Kwanzas (Kz)</label>
                  <input
                    className="ka-input"
                    type="number"
                    min="1000"
                    step="500"
                    placeholder={String(activeCondo?.monthlyFeeKz || 85000)}
                    value={form.amountKz || ''}
                    onChange={(e) => set('amountKz', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Data Limite</label>
                  <input
                    className="ka-input"
                    type="date"
                    value={form.dueDate || '2026-12-28'}
                    onChange={(e) => set('dueDate', e.target.value)}
                  />
                </div>
              </div>
              <div style={{ background: '#E8F4F4', borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: '#142B4A' }}>
                <strong>KONDO Pay:</strong> Uma referência única <strong>Multicaixa Express</strong> (Entidade{' '}
                <strong>{activeCondo?.multicaixaEntity}</strong>) será gerada automaticamente e enviada ao app KONDO Morador.
              </div>
            </>
          )}

          {modalType === 'access' && (
            <>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Nome do Visitante / Prestador *</label>
                  <input
                    className="ka-input"
                    required
                    placeholder="Ex.: Miguel Tchipa"
                    value={form.visitorName || ''}
                    onChange={(e) => set('visitorName', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Tipo de Acesso</label>
                  <select className="ka-select" value={form.type || 'Visitante'} onChange={(e) => set('type', e.target.value)}>
                    <option value="Visitante">Visitante</option>
                    <option value="Prestador">Prestador</option>
                    <option value="Entrega">Entrega</option>
                  </select>
                </div>
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Nº Bilhete de Identidade (BI)</label>
                  <input
                    className="ka-input"
                    placeholder="004910283LA041"
                    value={form.documentBi || ''}
                    onChange={(e) => set('documentBi', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Destino / Unidade</label>
                  <input
                    className="ka-input"
                    disabled={isResident && !!activeResident}
                    placeholder={residents[0]?.unit || 'Bloco A • Apt 204'}
                    value={isResident && activeResident ? activeResident.unit : form.unit || ''}
                    onChange={(e) => set('unit', e.target.value)}
                  />
                </div>
              </div>
              <div className="ka-field">
                <label>Portaria / Terminal</label>
                <select className="ka-select" value={form.gate || 'Portaria Principal (QR)'} onChange={(e) => set('gate', e.target.value)}>
                  <option value="Portaria Principal (QR)">Portaria Principal (QR)</option>
                  <option value="Portaria Pedonal (Facial)">Portaria Pedonal (Facial)</option>
                  <option value="Guarita Entregas">Guarita Entregas</option>
                </select>
              </div>
            </>
          )}

          {modalType === 'reservation' && (
            <>
              <div className="ka-field">
                <label>Área Comum</label>
                <select className="ka-select" value={form.area || 'Salão de Festas Principal'} onChange={(e) => set('area', e.target.value)}>
                  <option value="Salão de Festas Principal">Salão de Festas Principal</option>
                  <option value="Churrasqueira da Piscina">Churrasqueira da Piscina</option>
                  <option value="Campo Polidesportivo">Campo Polidesportivo</option>
                  <option value="Sala de Reuniões">Sala de Reuniões</option>
                </select>
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Unidade</label>
                  <input
                    className="ka-input"
                    disabled={isResident && !!activeResident}
                    placeholder={residents[0]?.unit || 'Bloco A • Apt 204'}
                    value={isResident && activeResident ? activeResident.unit : form.unit || ''}
                    onChange={(e) => set('unit', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Morador</label>
                  <input
                    className="ka-input"
                    disabled={isResident && !!activeResident}
                    placeholder={residents[0]?.name || 'Nome do morador'}
                    value={isResident && activeResident ? activeResident.name : form.residentName || ''}
                    onChange={(e) => set('residentName', e.target.value)}
                  />
                </div>
              </div>
              {isResident && (
                <div style={{ background: '#E8F4F4', borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: '#142B4A' }}>
                  <strong>KONDO Morador:</strong> O pedido será enviado com estado <strong>Pendente</strong> para aprovação do Síndico de{' '}
                  <strong>{activeCondo?.name}</strong>.
                </div>
              )}
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Data</label>
                  <input className="ka-input" type="date" value={form.date || '2026-12-27'} onChange={(e) => set('date', e.target.value)} />
                </div>
                <div className="ka-field">
                  <label>Taxa de Reserva (Kz)</label>
                  <input className="ka-input" type="number" min="0" step="5000" value={form.feeKz ?? 25000} onChange={(e) => set('feeKz', e.target.value)} />
                </div>
              </div>
            </>
          )}

          {modalType === 'ticket' && (
            <>
              <div className="ka-field">
                <label>Título da Manutenção / Ocorrência *</label>
                <input
                  className="ka-input"
                  required
                  placeholder="Ex.: Revisão do sistema de bombagem de água"
                  value={form.title || ''}
                  onChange={(e) => set('title', e.target.value)}
                />
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Categoria</label>
                  <select className="ka-select" value={form.category || 'Energia & Geradores'} onChange={(e) => set('category', e.target.value)}>
                    <option value="Energia & Geradores">Energia &amp; Geradores</option>
                    <option value="KONDO Access">KONDO Access</option>
                    <option value="Elevadores">Elevadores</option>
                    <option value="Hidráulica">Hidráulica</option>
                    <option value="Limpeza & Jardins">Limpeza &amp; Jardins</option>
                  </select>
                </div>
                <div className="ka-field">
                  <label>Prioridade</label>
                  <select className="ka-select" value={form.priority || 'Média'} onChange={(e) => set('priority', e.target.value)}>
                    <option value="Alta">Alta</option>
                    <option value="Média">Média</option>
                    <option value="Baixa">Baixa</option>
                  </select>
                </div>
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Localização</label>
                  <input
                    className="ka-input"
                    placeholder={isResident && activeResident ? activeResident.unit : 'Ex.: Bloco B • Cave'}
                    value={form.location ?? (isResident && activeResident ? activeResident.unit : '')}
                    onChange={(e) => set('location', e.target.value)}
                  />
                </div>
                {!isResident && (
                  <div className="ka-field">
                    <label>Responsável / Fornecedor</label>
                    <input
                      className="ka-input"
                      placeholder="Equipa Técnica Interna"
                      value={form.assignee || ''}
                      onChange={(e) => set('assignee', e.target.value)}
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {modalType === 'announcement' && (
            <>
              <div className="ka-field">
                <label>Assunto do Comunicado *</label>
                <input
                  className="ka-input"
                  required
                  placeholder="Ex.: Manutenção programada da piscina"
                  value={form.title || ''}
                  onChange={(e) => set('title', e.target.value)}
                />
              </div>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Canal de Envio</label>
                  <select className="ka-select" value={form.channel || 'KONDO Morador + WhatsApp'} onChange={(e) => set('channel', e.target.value)}>
                    <option value="KONDO Morador + WhatsApp">KONDO Morador + WhatsApp</option>
                    <option value="Push KONDO Morador">Push KONDO Morador</option>
                    <option value="E-mail + App">E-mail + App</option>
                  </select>
                </div>
                <div className="ka-field">
                  <label>Público</label>
                  <select className="ka-select" value={form.audience || 'Todos os moradores'} onChange={(e) => set('audience', e.target.value)}>
                    <option value="Todos os moradores">Todos os moradores</option>
                    <option value="Apenas proprietários">Apenas proprietários</option>
                    <option value="Comissão de gestão">Comissão de gestão</option>
                  </select>
                </div>
              </div>
              <div className="ka-field">
                <label>Mensagem *</label>
                <textarea
                  className="ka-textarea"
                  required
                  placeholder="Escreva a informação oficial para os condóminos..."
                  value={form.body || ''}
                  onChange={(e) => set('body', e.target.value)}
                />
              </div>
            </>
          )}

          <div className="ka-modal-foot">
            <button type="button" className="ka-btn ka-btn-outline" onClick={handleClose}>
              Cancelar
            </button>
            <button type="submit" className="ka-btn ka-btn-teal">
              Confirmar e Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
