const API_BASE = 'http://localhost:5000/api';

export const api = {
  // Auth
  login: async (email: string, password: string, role: string) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role })
    });
    return res.json();
  },

  register: async (data: { email: string; password: string; firstName: string; lastName: string; phone?: string }) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  getProfile: async () => {
    const token = localStorage.getItem('authToken');
    const res = await fetch(`${API_BASE}/auth/profile`, {
      headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) }
    });
    return res.json();
  },

  updateProfile: async (data: { firstName: string; lastName: string; phone?: string }) => {
    const token = localStorage.getItem('authToken');
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // Orders
  createOrder: async (type: string, details: Record<string, any>) => {
    const userStr = localStorage.getItem('user');
    const token = localStorage.getItem('authToken');
    const customerEmail = userStr ? JSON.parse(userStr).email : 'guest@logiflow.com';
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ type, details, customerEmail })
    });
    return res.json();
  },

  getOrders: async (type?: string) => {
    const userStr = localStorage.getItem('user');
    const token = localStorage.getItem('authToken');
    const customerEmail = userStr ? JSON.parse(userStr).email : '';
    
    let url = type ? `${API_BASE}/orders?type=${type}` : `${API_BASE}/orders`;
    if (customerEmail) {
      url += (url.includes('?') ? '&' : '?') + `customerEmail=${encodeURIComponent(customerEmail)}`;
    }
    
    const res = await fetch(url, {
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
    return res.json();
  },

  // Shipments
  trackShipment: async (trackingNumber: string) => {
    const res = await fetch(`${API_BASE}/shipments/${trackingNumber}`);
    return res.json();
  },

  createShipment: async (data: any) => {
    const res = await fetch(`${API_BASE}/shipments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // Fleet
  getFleetStats: async () => {
    const res = await fetch(`${API_BASE}/fleet/stats`);
    return res.json();
  },

  getVehicles: async () => {
    const res = await fetch(`${API_BASE}/fleet/vehicles`);
    return res.json();
  },

  // Warehouse
  getWarehouses: async () => {
    const res = await fetch(`${API_BASE}/warehouse/warehouses`);
    return res.json();
  },

  bookWarehouse: async (id: string, data: any) => {
    const res = await fetch(`${API_BASE}/warehouse/warehouses/${id}/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // Health
  healthCheck: async () => {
    const res = await fetch(`${API_BASE}/health`);
    return res.json();
  }
};
