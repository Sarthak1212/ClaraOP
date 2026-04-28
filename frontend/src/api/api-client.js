// API client that replaces the Base44 SDK
// This maps all Base44 entity/integration calls to our Node.js backend

const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('claraop_token');
}

function setToken(token) {
  localStorage.setItem('claraop_token', token);
}

function clearToken() {
  localStorage.removeItem('claraop_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    // Only redirect on 401 for non-auth endpoints (don't hijack login/register errors)
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      clearToken();
      window.location.href = '/Home';
    }
    throw { status: res.status, message: err.error || res.statusText, data: err };
  }

  return res.json();
}

// ─── Entity factory (replaces @/entities/* imports) ───
function createEntity(endpoint) {
  return {
    list: (sort) => request(`/${endpoint}?sort=${sort || '-created_date'}`),
    filter: (filters, sort) => request(`/${endpoint}/filter?sort=${sort || '-created_date'}`, {
      method: 'POST', body: JSON.stringify(filters)
    }),
    get: (id) => request(`/${endpoint}/${id}`),
    create: (data) => request(`/${endpoint}`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/${endpoint}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id) => request(`/${endpoint}/${id}`, { method: 'DELETE' }),
  };
}

// ─── All entities ───
export const User = {
  ...createEntity('auth/users'),
  me: () => request('/auth/me'),
  list: () => request('/auth/users'),
};

export const Campaign = createEntity('campaigns');
export const Deliverable = createEntity('deliverables');
export const Invoice = createEntity('invoices');
export const InvoiceTemplates = createEntity('invoice-templates');
export const Brand = createEntity('brands');
export const Payment = createEntity('payments');
export const Creator = createEntity('creators');
export const Contract = createEntity('contracts');
export const RightsLedger = createEntity('rights-ledger');
export const ProofPacket = createEntity('proof-packets');
export const OrgProfiles = createEntity('org-profiles');
export const OrgSettings = createEntity('org-settings');
export const nx_connected_accounts = createEntity('connected-accounts');
export const nx_email_intake_queue = createEntity('email-intake');
export const nx_parsed_campaign_drafts = createEntity('parsed-drafts');
export const nx_app_events = createEntity('app-events');
export const MarketplaceInterest = createEntity('marketplace-interest');
export const CreatorPayment = createEntity('creator-payments');
export const CampaignNote = createEntity('campaign-notes');

// ─── Notifications ───
export const Notifications = {
  list: () => request('/notifications'),
  unreadCount: () => request('/notifications/unread-count'),
  markRead: (id) => request(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllRead: () => request('/notifications/read-all', { method: 'PUT' }),
  send: (data) => request('/notifications/send', { method: 'POST', body: JSON.stringify(data) }),
};

// ─── Admin API ───
export const AdminAPI = {
  getUsers: () => request('/admin/users'),
  updateRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) }),
  deactivateUser: (id) => request(`/admin/users/${id}/deactivate`, { method: 'PUT' }),
  activateUser: (id) => request(`/admin/users/${id}/activate`, { method: 'PUT' }),
  getOrgs: () => request('/admin/orgs'),
  updateOrg: (id, data) => request(`/admin/orgs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getOrgSettings: () => request('/admin/org-settings'),
  updateOrgSettings: (id, data) => request(`/admin/org-settings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getStats: () => request('/admin/stats'),
  getCreatorPerformance: () => request('/admin/creator-performance'),
  getCampaigns: () => request('/admin/campaigns'),
  getInvoices: () => request('/admin/invoices'),
  getDeliverables: () => request('/admin/deliverables'),
};

// ─── Integrations (replaces base44.integrations.Core.*) ───
export async function UploadFile({ file }) {
  const token = getToken();
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) throw new Error('Upload failed');
  return res.json(); // { file_url }
}

export async function InvokeLLM({ prompt, response_json_schema }) {
  return request('/integrations/invoke-llm', {
    method: 'POST',
    body: JSON.stringify({ prompt, response_json_schema }),
  });
}

export async function SendEmail({ to, subject, body }) {
  return request('/email/send', {
    method: 'POST',
    body: JSON.stringify({ to, subject, body }),
  });
}

// ─── Gmail functions (replaces @/functions/*) ───
export async function getOAuthConfig() {
  return request('/gmail/oauth/config');
}

export async function signStateToken({ userId, redirectUri }) {
  return request('/gmail/oauth/sign-state', {
    method: 'POST',
    body: JSON.stringify({ userId, redirectUri }),
  });
}

export async function processGoogleOAuth({ code, state }) {
  return request('/gmail/oauth/process', {
    method: 'POST',
    body: JSON.stringify({ code, state }),
  });
}

export async function nxGmail_fetchEmails() {
  return request('/gmail/oauth/fetch-emails', { method: 'POST' });
}

// ─── Auth helpers (replaces base44.auth.*) ───
export const auth = {
  me: () => request('/auth/me'),
  login: async (email, password) => {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    return data;
  },
  register: async (email, password, full_name, role) => {
    const data = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name, role }),
    });
    setToken(data.token);
    return data;
  },
  logout: (redirectUrl) => {
    clearToken();
    if (redirectUrl) window.location.href = redirectUrl;
  },
  redirectToLogin: (returnUrl) => {
    localStorage.setItem('claraop_return_url', returnUrl || '/Dashboard');
    // Use soft navigation — don't reload the page
    window.history.pushState({}, '', '/login');
    window.dispatchEvent(new PopStateEvent('popstate'));
  },
  getToken,
  setToken,
};

// ─── Default export matching base44 client shape ───
const apiClient = {
  auth,
  integrations: {
    Core: { UploadFile, InvokeLLM, SendEmail },
  },
};

export default apiClient;
