const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  // Extract token from localStorage as fallback if cookies are blocked in cross-origin dev
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('bank_token');
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const config = {
    ...options,
    headers,
    credentials: 'include', // send HTTP-only cookies
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errorMessage = data.message || (data.errors && data.errors[0]?.message) || `Request failed with status ${res.status}`;
      const error = new Error(errorMessage);
      error.status = res.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      throw new Error('Backend server is unreachable. Please verify that the backend is running on port 5000.');
    }
    throw err;
  }
}

export const api = {
  // Auth
  login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getCurrentUser: () => apiRequest('/auth/me'),

  // Accounts
  getAccounts: () => apiRequest('/accounts'),
  getAccount: (id) => apiRequest(`/accounts/${id}`),
  getAccountBalance: (id, asOf) => apiRequest(`/accounts/${id}/balance${asOf ? `?asOf=${asOf}` : ''}`),
  createAccount: (data) => apiRequest('/accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateAccount: (id, data) => apiRequest(`/accounts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteAccount: (id) => apiRequest(`/accounts/${id}`, { method: 'DELETE' }),

  // Users (Admin)
  getUsers: () => apiRequest('/users'),
  createUser: (data) => apiRequest('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data) => apiRequest(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteUser: (id) => apiRequest(`/users/${id}`, { method: 'DELETE' }),

  // Transactions
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/transactions${qs ? `?${qs}` : ''}`);
  },
  getTransaction: (id) => apiRequest(`/transactions/${id}`),
  createTransaction: (data) => apiRequest('/transactions', { method: 'POST', body: JSON.stringify(data) }),
  updateTransaction: (id, data) => apiRequest(`/transactions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  voidTransaction: (id, voidReason) => apiRequest(`/transactions/${id}/void`, { method: 'PATCH', body: JSON.stringify({ voidReason }) }),

  // Transfers
  getTransfers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/transfers${qs ? `?${qs}` : ''}`);
  },
  createTransfer: (data) => apiRequest('/transfers', { method: 'POST', body: JSON.stringify(data) }),
  voidTransfer: (id, voidReason) => apiRequest(`/transfers/${id}/void`, { method: 'PATCH', body: JSON.stringify({ voidReason }) }),

  // Categories
  getCategories: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/categories${qs ? `?${qs}` : ''}`);
  },
  createCategory: (data) => apiRequest('/categories', { method: 'POST', body: JSON.stringify(data) }),

  // Dashboard
  getDashboardSummary: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/dashboard/summary${qs ? `?${qs}` : ''}`);
  },
  getMonthlyChart: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/dashboard/monthly-chart${qs ? `?${qs}` : ''}`);
  },
  getAccountComparison: () => apiRequest('/dashboard/account-comparison'),
  getRecentTransactions: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/dashboard/recent-transactions${qs ? `?${qs}` : ''}`);
  },

  // Reports
  getMonthlyReport: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/reports/monthly${qs ? `?${qs}` : ''}`);
  },
  getYearlyReport: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/reports/yearly${qs ? `?${qs}` : ''}`);
  },

  // Reconciliations
  checkReconciliation: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/reconciliations/check${qs ? `?${qs}` : ''}`);
  },
  getReconciliations: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/reconciliations${qs ? `?${qs}` : ''}`);
  },
  saveReconciliation: (data) => apiRequest('/reconciliations', { method: 'POST', body: JSON.stringify(data) }),

  // Audit Logs
  getAuditLogs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/audit-logs${qs ? `?${qs}` : ''}`);
  },

  // Accountant Notes & Reports for Boss
  getNotes: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/notes${qs ? `?${qs}` : ''}`);
  },
  createNote: (data) => apiRequest('/notes', { method: 'POST', body: JSON.stringify(data) }),
  markNoteRead: (id) => apiRequest(`/notes/${id}/read`, { method: 'PATCH' }),
  deleteNote: (id) => apiRequest(`/notes/${id}`, { method: 'DELETE' }),

  // Traites (Effets de commerce)
  getTraites: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/traites${qs ? `?${qs}` : ''}`);
  },
  createTraite: (data) => apiRequest('/traites', { method: 'POST', body: JSON.stringify(data) }),
  updateTraiteStatus: (id, status) =>
    apiRequest(`/traites/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteTraite: (id) => apiRequest(`/traites/${id}`, { method: 'DELETE' }),
};
