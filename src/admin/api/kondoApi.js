/**
 * Cliente HTTP oficial da API KONDO (/api/kondo/*)
 * Usa cookies HttpOnly (credentials: 'include') para sessões assinadas pelo servidor.
 */

async function request(path, { method = 'GET', body } = {}) {
  const opts = {
    method,
    credentials: 'include',
    headers: {},
  };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }

  const res = await fetch(`/api/kondo${path}`, opts);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  return { ok: res.ok, status: res.status, data };
}

export const kondoApi = {
  health: () => request('/health'),
  login: (identifier, password, rememberMe = true) =>
    request('/auth/login', { method: 'POST', body: { identifier, password, rememberMe } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  bootstrap: () => request('/bootstrap'),

  createCondominium: (payload) => request('/condominiums', { method: 'POST', body: payload }),
  updateCondominium: (condoId, payload) =>
    request(`/condominiums/${encodeURIComponent(condoId)}`, { method: 'PATCH', body: payload }),
  toggleArchiveCondominium: (condoId) =>
    request(`/condominiums/${encodeURIComponent(condoId)}/archive`, { method: 'PATCH' }),
  deleteCondominium: (condoId, confirmCode) =>
    request(`/condominiums/${encodeURIComponent(condoId)}`, {
      method: 'DELETE',
      body: { confirmCode },
    }),
  toggleModule: (condoId, moduleKey) =>
    request(`/condominiums/${encodeURIComponent(condoId)}/modules`, {
      method: 'PATCH',
      body: { moduleKey },
    }),
  getAuditLogs: () => request('/audit-logs'),

  createTeamUser: (payload) => request('/team', { method: 'POST', body: payload }),
  updateTeamUser: (userId, payload) =>
    request(`/team/${encodeURIComponent(userId)}`, { method: 'PATCH', body: payload }),
  deleteTeamUser: (userId) =>
    request(`/team/${encodeURIComponent(userId)}`, { method: 'DELETE' }),
  toggleTeamUserStatus: (userId) =>
    request(`/team/${encodeURIComponent(userId)}/status`, { method: 'PATCH' }),
  resetTeamUserPassword: (userId, password) =>
    request(`/team/${encodeURIComponent(userId)}/password`, {
      method: 'PATCH',
      body: { password },
    }),

  createResident: (payload) => request('/residents', { method: 'POST', body: payload }),
  updateResident: (residentId, payload) =>
    request(`/residents/${encodeURIComponent(residentId)}`, { method: 'PATCH', body: payload }),
  deleteResident: (residentId) =>
    request(`/residents/${encodeURIComponent(residentId)}`, { method: 'DELETE' }),
  toggleBiometric: (residentId) =>
    request(`/residents/${encodeURIComponent(residentId)}/biometric`, { method: 'PATCH' }),

  createInvoice: (payload) => request('/invoices', { method: 'POST', body: payload }),
  emitMonthlyBatch: (condominiumId, options = {}) =>
    request('/invoices/batch', { method: 'POST', body: { condominiumId, ...options } }),
  updateInvoiceStatus: (invoiceId, status) =>
    request(`/invoices/${encodeURIComponent(invoiceId)}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  createAccessPass: (payload) => request('/access-logs', { method: 'POST', body: payload }),
  updateAccessStatus: (accessId, status) =>
    request(`/access-logs/${encodeURIComponent(accessId)}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  createReservation: (payload) => request('/reservations', { method: 'POST', body: payload }),
  updateReservationStatus: (rsvId, status) =>
    request(`/reservations/${encodeURIComponent(rsvId)}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  createTicket: (payload) => request('/tickets', { method: 'POST', body: payload }),
  cycleTicket: (ticketId) =>
    request(`/tickets/${encodeURIComponent(ticketId)}/cycle`, { method: 'PATCH' }),

  createAnnouncement: (payload) => request('/announcements', { method: 'POST', body: payload }),
  orderService: (payload) => request('/services/order', { method: 'POST', body: payload }),
  updateServiceProvider: (providerId, payload) =>
    request(`/services/${encodeURIComponent(providerId)}`, { method: 'PATCH', body: payload }),

  createParcel: (payload) => request('/parcels', { method: 'POST', body: payload }),
  deliverParcel: (parcelId, pickupCode = '') =>
    request(`/parcels/${encodeURIComponent(parcelId)}/deliver`, {
      method: 'POST',
      body: pickupCode ? { pickupCode } : {},
    }),

  createAssembly: (payload) => request('/assemblies', { method: 'POST', body: payload }),
  voteAssembly: (assemblyId, choice, unit = '') =>
    request(`/assemblies/${encodeURIComponent(assemblyId)}/vote`, {
      method: 'POST',
      body: { choice, ...(unit ? { unit } : {}) },
    }),
  closeAssembly: (assemblyId) =>
    request(`/assemblies/${encodeURIComponent(assemblyId)}/close`, { method: 'POST' }),

  createDocument: (payload) => request('/documents', { method: 'POST', body: payload }),
  deleteDocument: (docId) =>
    request(`/documents/${encodeURIComponent(docId)}`, { method: 'DELETE' }),
};
