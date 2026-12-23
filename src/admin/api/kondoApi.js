/**
 * Cliente HTTP oficial da API KONDO (/api/kondo/*)
 * - Web: cookies HttpOnly (credentials: 'include')
 * - App Nativo iOS/Android (Capacitor): VITE_API_BASE_URL + Authorization Bearer Token
 */

const NATIVE_TOKEN_KEY = 'kondo_native_token_v1';
let activeOrgHeader = '';

export function setApiActiveOrg(orgId) {
  activeOrgHeader = String(orgId || '').trim();
}

export function getApiBaseUrl() {
  const configured =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '';
  return String(configured).replace(/\/+$/, '');
}

export function isNativeAppRuntime() {
  if (typeof window === 'undefined') return false;
  if (window.Capacitor?.isNativePlatform?.()) return true;
  return window.location?.protocol === 'capacitor:' || window.location?.protocol === 'ionic:';
}

function getNativeToken() {
  try {
    return window.localStorage.getItem(NATIVE_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setNativeToken(token) {
  try {
    if (token) window.localStorage.setItem(NATIVE_TOKEN_KEY, String(token));
    else window.localStorage.removeItem(NATIVE_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, { method = 'GET', body, activeCondoId = '' } = {}) {
  const nativeMode = isNativeAppRuntime();
  const opts = {
    method,
    credentials: 'include',
    headers: {},
  };
  if (activeCondoId) {
    opts.headers['X-Kondo-Active-Condo'] = String(activeCondoId);
  }
  if (activeOrgHeader) {
    opts.headers['X-Kondo-Active-Org'] = activeOrgHeader;
  }
  if (nativeMode) {
    opts.headers['X-Kondo-Client'] = 'native';
    const token = getNativeToken();
    if (token) opts.headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }

  const res = await fetch(`${getApiBaseUrl()}/api/kondo${path}`, opts);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (nativeMode) {
    if (path === '/auth/login' && res.ok && data?.token) {
      setNativeToken(data.token);
    } else if (path === '/auth/logout' || res.status === 401) {
      setNativeToken('');
    }
  }
  return { ok: res.ok, status: res.status, data };
}

export const kondoApi = {
  health: () => request('/health'),
  login: (identifier, password, rememberMe = true) =>
    request('/auth/login', { method: 'POST', body: { identifier, password, rememberMe } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  bootstrap: () => request('/bootstrap'),

  createOrganization: (payload) => request('/organizations', { method: 'POST', body: payload }),
  updateOrganization: (orgId, payload) =>
    request(`/organizations/${encodeURIComponent(orgId)}`, { method: 'PATCH', body: payload }),

  createCondominium: (payload) => request('/condominiums', { method: 'POST', body: payload }),
  updateCondominium: (condoId, payload, activeCondoId = '') =>
    request(`/condominiums/${encodeURIComponent(condoId)}`, { method: 'PATCH', body: payload, activeCondoId }),
  toggleArchiveCondominium: (condoId, activeCondoId = '') =>
    request(`/condominiums/${encodeURIComponent(condoId)}/archive`, { method: 'PATCH', activeCondoId }),
  deleteCondominium: (condoId, confirmCode, activeCondoId = '') =>
    request(`/condominiums/${encodeURIComponent(condoId)}`, {
      method: 'DELETE',
      body: { confirmCode },
      activeCondoId,
    }),
  toggleModule: (condoId, moduleKey, activeCondoId = '') =>
    request(`/condominiums/${encodeURIComponent(condoId)}/modules`, {
      method: 'PATCH',
      body: { moduleKey },
      activeCondoId,
    }),
  getAuditLogs: () => request('/audit-logs'),
  getLeads: () => request('/leads'),
  updateLeadStatus: (leadId, status, notes) =>
    request(`/leads/${encodeURIComponent(leadId)}/status`, {
      method: 'PATCH',
      body: notes !== undefined ? { status, notes } : { status },
    }),
  deleteLead: (leadId) => request(`/leads/${encodeURIComponent(leadId)}`, { method: 'DELETE' }),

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
  updateInvoiceStatus: (invoiceId, status, paymentMethod = '') =>
    request(`/invoices/${encodeURIComponent(invoiceId)}/status`, {
      method: 'PATCH',
      body: paymentMethod ? { status, paymentMethod } : { status },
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
  deleteTicket: (ticketId) =>
    request(`/tickets/${encodeURIComponent(ticketId)}`, { method: 'DELETE' }),

  createAnnouncement: (payload) => request('/announcements', { method: 'POST', body: payload }),
  orderService: (payload) => request('/services/order', { method: 'POST', body: payload }),
  createServiceProvider: (payload) => request('/services', { method: 'POST', body: payload }),
  updateServiceProvider: (providerId, payload) =>
    request(`/services/${encodeURIComponent(providerId)}`, { method: 'PATCH', body: payload }),
  deleteServiceProvider: (providerId) =>
    request(`/services/${encodeURIComponent(providerId)}`, { method: 'DELETE' }),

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

  initiateGpoPayment: (payload) => request('/payments/gpo/initiate', { method: 'POST', body: payload }),
  reviewPaymentTransaction: (txId, decision) =>
    request(`/payments/transactions/${encodeURIComponent(txId)}/review`, {
      method: 'POST',
      body: { decision },
    }),

  sendWhatsAppAuto: (payload) => request('/notifications/whatsapp', { method: 'POST', body: payload }),

  createAccessTerminal: (payload) => request('/access-terminals', { method: 'POST', body: payload }),
  pingAccessTerminal: (termId) =>
    request(`/access-terminals/${encodeURIComponent(termId)}/ping`, { method: 'POST' }),
};
