import React, { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useKondoStore } from '../store/useKondoStore';

function getDefaultFutureDate(daysAhead = 7) {
  const d = new Date(Date.now() + daysAhead * 86400000);
  return d.toISOString().slice(0, 10);
}

export function AdminModals({ modalType, onClose }) {
  const {
    activeOrg,
    orgCondominiums,
    activeOrgCondominiums,
    activeCondo,
    activeRole,
    roleConfig,
    activeResident,
    residents,
    addCondominium,
    addTeamUser,
    addResident,
    addInvoice,
    addAccessPass,
    addReservation,
    addTicket,
    addAnnouncement,
  } = useKondoStore();

  const [form, setForm] = useState({});
  const [formErr, setFormErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleClose = useCallback(() => {
    if (submitting) return;
    setForm({});
    setFormErr('');
    onClose();
  }, [submitting, onClose]);

  useEffect(() => {
    if (!modalType) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalType, handleClose]);

  if (!modalType) return null;

  const isResident = activeRole === 'RESIDENT_OWNER';
  const isConcierge = activeRole === 'STAFF_CONCIERGE';
  const condoMods = activeCondo?.modules || {};

  // Enforce RBAC permission boundary + active condo module switches on modal actions
  const modalAllowed =
    (modalType === 'condo' && roleConfig.canCreateCondo) ||
    (modalType === 'team_user' && Boolean(roleConfig.canManageTeam)) ||
    (modalType === 'resident' && roleConfig.canManageBiometrics) ||
    (modalType === 'invoice' &&
      (activeRole === 'SUPER_ADMIN' || activeRole === 'TENANT_ADMIN' || activeRole === 'CONDO_MANAGER') &&
      condoMods.pay !== false) ||
    (modalType === 'announcement' && roleConfig.canCreateAnnouncement) ||
    (modalType === 'access' && condoMods.access !== false) ||
    (modalType === 'reservation' && !isConcierge && condoMods.reservations !== false) ||
    modalType === 'ticket';

  if (!modalAllowed) return null;

  const set = (k, val) => {
    setForm((cur) => ({ ...cur, [k]: val }));
    if (formErr) setFormErr('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormErr('');
    let res = { ok: true };

    setSubmitting(true);
    try {
      if (modalType === 'condo') {
        if (!form.name?.trim()) {
          setFormErr('Indique o nome do condomínio.');
          return;
        }
        if (form.syndicEmail && String(form.syndicPassword || '').trim().length < 6) {
          setFormErr('Para criar login do Síndico, indique uma palavra-passe com um mínimo de 6 caracteres.');
          return;
        }
        res = await addCondominium({
          name: form.name,
          code: form.code || 'KND-04',
          location: form.location || 'Luanda Sul — Angola',
          nif: form.nif || activeOrg.nif,
          totalUnits: form.totalUnits || 80,
          occupiedUnits: form.occupiedUnits || 65,
          monthlyFeeKz: form.monthlyFeeKz || 75000,
          syndicName: form.syndicName || 'Síndico a definir',
          syndicPhone: form.syndicPhone || '+244 923 000 000',
          syndicEmail: form.syndicEmail || '',
          syndicPassword: form.syndicPassword || '',
        });
      } else if (modalType === 'team_user') {
        const targetRole = form.role || 'CONDO_MANAGER';
        res = await addTeamUser({
          role: targetRole,
          name: form.name || '',
          email: form.email || '',
          phone: form.phone || '+244 923 000 000',
          password: form.password || '',
          title: form.title || '',
          condominiumId:
            targetRole === 'TENANT_ADMIN'
              ? null
              : form.condominiumId || activeCondo?.id || activeOrgCondominiums[0]?.id,
          setAsPrimarySyndic: form.setAsPrimarySyndic !== false,
        });
      } else if (modalType === 'resident') {
        if (!form.name?.trim() || !form.unit?.trim()) {
          setFormErr('Nome completo e unidade/fracção são obrigatórios.');
          return;
        }
        if (form.password && String(form.password).trim().length < 6) {
          setFormErr('A palavra-passe inicial deve ter pelo menos 6 caracteres.');
          return;
        }
        res = await addResident({
          name: form.name,
          unit: form.unit,
          role: form.role || 'Proprietário',
          bi: form.bi || '006128490LA047',
          phone: form.phone || '+244 923 000 000',
          email: (form.email || '').trim(),
          password: (form.password || '').trim(),
          vehicle: form.vehicle || 'Sem viatura',
          biometricStatus: form.biometricStatus || 'Pendente',
        });
      } else if (modalType === 'invoice') {
        const selectedRes = residents.find((r) => r.id === form.residentId) || residents[0];
        res = await addInvoice({
          unit: form.unit || selectedRes?.unit || 'Bloco A • Apt 101',
          residentName: form.residentName || selectedRes?.name || 'Condómino',
          description: form.description || 'Quota Ordinária Mensal',
          amountKz: form.amountKz || activeCondo?.monthlyFeeKz || 85000,
          dueDate: form.dueDate || getDefaultFutureDate(10),
        });
      } else if (modalType === 'access') {
        if (!form.visitorName?.trim()) {
          setFormErr('Indique o nome do visitante ou prestador.');
          return;
        }
        res = await addAccessPass({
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
        res = await addReservation({
          area: form.area || 'Salão de Festas Principal',
          unit: isResident && activeResident ? activeResident.unit : form.unit || residents[0]?.unit || 'Bloco A • Apt 204',
          residentName:
            isResident && activeResident
              ? activeResident.name
              : form.residentName || residents[0]?.name || 'Morador',
          date: form.date || getDefaultFutureDate(7),
          slot: form.slot || '14:00 – 21:00',
          feeKz: isResident ? undefined : form.feeKz ?? 25000,
          status: isResident ? 'Pendente' : 'Confirmada',
        });
      } else if (modalType === 'ticket') {
        if (!form.title?.trim()) {
          setFormErr('Indique o título da manutenção ou ocorrência.');
          return;
        }
        res = await addTicket({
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
        if (!form.title?.trim() || !form.body?.trim()) {
          setFormErr('Assunto e mensagem do comunicado são obrigatórios.');
          return;
        }
        res = await addAnnouncement({
          title: form.title,
          channel: form.channel || 'KONDO Morador + WhatsApp',
          audience: form.audience || 'Todos os moradores',
          body: form.body,
        });
      }

      if (res && !res.ok) {
        setFormErr(res.error || 'Não foi possível concluir o registo.');
        return;
      }

      setForm({});
      setFormErr('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const titles = {
    condo: `Novo Condomínio — ${activeOrg.name}`,
    team_user: `Registar Síndico / Equipa — ${activeOrg.name}`,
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
              <div style={{ background: '#F4F7FA', border: '1px solid #DCE5EE', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#142B4A' }}>
                  Criar acesso de login para o Síndico (opcional)
                </div>
                <div className="ka-form-grid">
                  <div className="ka-field">
                    <label>E-mail do Síndico</label>
                    <input
                      className="ka-input"
                      type="email"
                      placeholder="sindico@condominio.co.ao"
                      value={form.syndicEmail || ''}
                      onChange={(e) => set('syndicEmail', e.target.value)}
                    />
                  </div>
                  <div className="ka-field">
                    <label>Palavra-passe inicial (mín. 6)</label>
                    <input
                      className="ka-input"
                      type="password"
                      placeholder="Ex.: kondo123"
                      value={form.syndicPassword || ''}
                      onChange={(e) => set('syndicPassword', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {modalType === 'team_user' && (
            <>
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Perfil de Acesso *</label>
                  <select
                    className="ka-select"
                    value={form.role || 'CONDO_MANAGER'}
                    onChange={(e) => set('role', e.target.value)}
                  >
                    <option value="CONDO_MANAGER">KONDO Síndico (Gestor do Condomínio)</option>
                    <option value="STAFF_CONCIERGE">Portaria / Segurança (KONDO Access)</option>
                    <option value="TENANT_ADMIN">KONDO Admin (Administradora)</option>
                  </select>
                </div>
                {(form.role || 'CONDO_MANAGER') !== 'TENANT_ADMIN' && (
                  <div className="ka-field">
                    <label>Condomínio Vinculado *</label>
                    <select
                      className="ka-select"
                      value={form.condominiumId || activeCondo?.id || activeOrgCondominiums[0]?.id || ''}
                      onChange={(e) => set('condominiumId', e.target.value)}
                    >
                      {(activeOrgCondominiums.length > 0 ? activeOrgCondominiums : orgCondominiums).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>Nome Completo *</label>
                  <input
                    className="ka-input"
                    required
                    placeholder="Ex.: Eng.º Paulo Kambinda"
                    value={form.name || ''}
                    onChange={(e) => set('name', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Cargo / Função</label>
                  <input
                    className="ka-input"
                    placeholder={(form.role || 'CONDO_MANAGER') === 'CONDO_MANAGER' ? 'Síndico Eleito' : 'Operador de Guarita'}
                    value={form.title || ''}
                    onChange={(e) => set('title', e.target.value)}
                  />
                </div>
              </div>

              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>E-mail de Login *</label>
                  <input
                    className="ka-input"
                    type="email"
                    required
                    placeholder="sindico@condominio.co.ao"
                    value={form.email || ''}
                    onChange={(e) => set('email', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Telemóvel (+244)</label>
                  <input
                    className="ka-input"
                    placeholder="+244 923 000 000"
                    value={form.phone || ''}
                    onChange={(e) => set('phone', e.target.value)}
                  />
                </div>
              </div>

              <div className="ka-field">
                <label>Palavra-passe Inicial (mínimo 6 caracteres) *</label>
                <input
                  className="ka-input"
                  type="text"
                  required
                  placeholder="Ex.: kondo123"
                  value={form.password || ''}
                  onChange={(e) => set('password', e.target.value)}
                />
              </div>

              {(form.role || 'CONDO_MANAGER') === 'CONDO_MANAGER' && (
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, color: '#142B4A', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.setAsPrimarySyndic !== false}
                    onChange={(e) => set('setAsPrimarySyndic', e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: '#167C80' }}
                  />
                  <span>Definir como Síndico titular exibido no cartão deste condomínio</span>
                </label>
              )}

              <div style={{ background: '#E8F4F4', borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: '#142B4A' }}>
                <strong>Acesso imediato:</strong> Após guardar, o utilizador já pode entrar em <strong>/login</strong> com este e-mail e palavra-passe — verá apenas o painel permitido ao seu perfil.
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
              <div className="ka-form-grid">
                <div className="ka-field">
                  <label>E-mail de Login</label>
                  <input
                    className="ka-input"
                    type="email"
                    placeholder="morador@email.co.ao"
                    value={form.email || ''}
                    onChange={(e) => set('email', e.target.value)}
                  />
                </div>
                <div className="ka-field">
                  <label>Palavra-passe Inicial (opcional)</label>
                  <input
                    className="ka-input"
                    type="text"
                    placeholder="Padrão: kondo123"
                    value={form.password || ''}
                    onChange={(e) => set('password', e.target.value)}
                  />
                </div>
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
                    value={form.dueDate || getDefaultFutureDate(10)}
                    onChange={(e) => set('dueDate', e.target.value)}
                  />
                </div>
              </div>
              <div style={{ background: '#E8F4F4', borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: '#142B4A' }}>
                <strong>KONDO Pay:</strong> Uma referência única <strong>Multicaixa Express</strong> (Entidade{' '}
                <strong>{activeCondo?.multicaixaEntity}</strong>) será gerada automaticamente e enviada à app KONDO Morador.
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
                  <input className="ka-input" type="date" value={form.date || getDefaultFutureDate(7)} onChange={(e) => set('date', e.target.value)} />
                </div>
                {!isResident ? (
                  <div className="ka-field">
                    <label>Taxa de Reserva (Kz)</label>
                    <input className="ka-input" type="number" min="0" step="5000" value={form.feeKz ?? 25000} onChange={(e) => set('feeKz', e.target.value)} />
                  </div>
                ) : (
                  <div className="ka-field">
                    <label>Taxa de Reserva</label>
                    <input className="ka-input" disabled value="Tabela oficial do condomínio" />
                  </div>
                )}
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

          {formErr && (
            <div style={{ background: '#FEE2E2', border: '1px solid #FECACA', color: '#B42318', borderRadius: '10px', padding: '10px 12px', fontSize: '12.5px', fontWeight: 700 }}>
              {formErr}
            </div>
          )}

          <div className="ka-modal-foot">
            <button type="button" className="ka-btn ka-btn-outline" onClick={handleClose} disabled={submitting}>
              Cancelar
            </button>
            <button type="submit" className="ka-btn ka-btn-teal" disabled={submitting}>
              {submitting ? 'A guardar...' : 'Confirmar e Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
