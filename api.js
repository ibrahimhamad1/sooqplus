// API Helper for Frontend
const API_BASE_URL = window.location.origin + '/api';

// Get token from localStorage
function getToken() {
  return localStorage.getItem('token');
}

// API request helper
async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'حدث خطأ');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Auth API
const authAPI = {
  register: (data) => apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  login: (data) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  getMe: () => apiRequest('/auth/me'),
  
  logout: () => apiRequest('/auth/logout', { method: 'POST' })
};

// Ads API
export const adsAPI = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/ads?${query}`);
  },
  
  getOne: (id) => apiRequest(`/ads/${id}`),
  
  create: (data) => apiRequest('/ads', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  update: (id, data) => apiRequest(`/ads/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  
  delete: (id) => apiRequest(`/ads/${id}`, {
    method: 'DELETE'
  }),
  
  save: (id) => apiRequest(`/ads/${id}/save`, {
    method: 'POST'
  }),
  
  favorite: (id) => apiRequest(`/ads/${id}/favorite`, {
    method: 'POST'
  })
};

// Categories API
const categoriesAPI = {
  getAll: () => apiRequest('/categories'),
  
  getOne: (id) => apiRequest(`/categories/${id}`)
};

// Payments API
const paymentsAPI = {
  create: (data) => apiRequest('/payments/create', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  verify: (paymentId) => apiRequest(`/payments/verify/${paymentId}`, {
    method: 'POST'
  }),
  
  getMethods: () => apiRequest('/payments/methods'),
  
  getHistory: () => apiRequest('/payments/history')
};

// Upload API
const uploadAPI = {
  image: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return fetch(`${API_BASE_URL}/upload/image`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      },
      body: formData
    }).then(res => res.json())
  },
  
  images: (files) => {
    const formData = new FormData();
    files.forEach(file => formData.append('images', file));
    return fetch(`${API_BASE_URL}/upload/images`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      },
      body: formData
    }).then(res => res.json())
  },
  
  video: (file) => {
    const formData = new FormData();
    formData.append('video', file);
    return fetch(`${API_BASE_URL}/upload/video`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      },
      body: formData
    }).then(res => res.json())
  }
};

// Users API
const usersAPI = {
  getOne: (id) => apiRequest(`/users/${id}`),
  
  getAds: (id) => apiRequest(`/users/${id}/ads`),
  
  updateProfile: (data) => apiRequest('/users/profile', {
    method: 'PUT',
    body: JSON.stringify(data)
  })
};

// Admin API
const adminAPI = {
  getStats: () => apiRequest('/admin/stats'),
  
  approveAd: (id) => apiRequest(`/admin/ads/${id}/approve`, {
    method: 'POST'
  }),
  
  rejectAd: (id) => apiRequest(`/admin/ads/${id}/reject`, {
    method: 'POST'
  }),
  
  getSettings: () => apiRequest('/admin/settings'),
  
  updateSettings: (data) => apiRequest('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(data)
  })
};

// Analytics API
const analyticsAPI = {
  track: (data) => apiRequest('/analytics/track', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  get: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/analytics?${query}`);
  }
};

// Messages API
const messagesAPI = {
  getConversations: () => apiRequest('/messages/conversations'),
  
  getMessages: (conversationId) => apiRequest(`/messages/conversations/${conversationId}/messages`),
  
  sendMessage: (conversationId, content) => apiRequest(`/messages/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content })
  }),
  
  createConversation: (data) => apiRequest('/messages/conversations', {
    method: 'POST',
    body: JSON.stringify(data)
  })
};

// Notifications API
const notificationsAPI = {
  getAll: () => apiRequest('/notifications'),
  
  markAsRead: (id) => apiRequest(`/notifications/${id}/read`, {
    method: 'POST'
  })
};

// Stories API
const storiesAPI = {
  getAll: () => apiRequest('/stories'),
  
  getUserStories: (userId) => apiRequest(`/stories/user/${userId}`),
  
  getOne: (id) => apiRequest(`/stories/${id}`),
  
  create: (data) => apiRequest('/stories', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  delete: (id) => apiRequest(`/stories/${id}`, {
    method: 'DELETE'
  }),
  
  trackView: (id) => apiRequest(`/stories/${id}/view`, {
    method: 'POST'
  })
};

// Wallet API
const walletAPI = {
  getBalance: () => apiRequest('/wallet/balance'),
  
  getPaymentMethods: () => apiRequest('/wallet/payment-methods'),
  
  topup: (data) => apiRequest('/wallet/topup', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  
  getTransactions: (page = 1, limit = 20) => apiRequest(`/wallet/transactions?page=${page}&limit=${limit}`)
};

// Make API available globally
window.API = {
  auth: authAPI,
  ads: adsAPI,
  categories: categoriesAPI,
  payments: paymentsAPI,
  upload: uploadAPI,
  users: usersAPI,
  admin: adminAPI,
  analytics: analyticsAPI,
  messages: messagesAPI,
  notifications: notificationsAPI,
  stories: storiesAPI,
  wallet: walletAPI
};

