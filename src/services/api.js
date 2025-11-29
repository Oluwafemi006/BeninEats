import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

// API Configuration is now imported from config.js

// Axios-like wrapper
class APIClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const token = await AsyncStorage.getItem('auth_token');

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw {
          status: response.status,
          message: data.detail || data.error || 'Request failed',
          data,
        };
      }

      return data;
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw {
        status: 0,
        message: error.message || 'Network error',
        data: error,
      };
    }
  }

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  patch(endpoint, body) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

const api = new APIClient(API_BASE_URL);

// Auth endpoints
export const authAPI = {
  register: (data) => api.post('/auth/register/', data),
  login: (data) => api.post('/auth/login/', data),
  logout: () => api.post('/auth/logout/', {}),
};

// Restaurant endpoints
export const restaurantAPI = {
  list: () => api.get('/restaurants/'),
  get: (id) => api.get(`/restaurants/${id}/`),
  getMenu: (id) => api.get(`/restaurants/${id}/menu/`),
  getOpen: () => api.get('/restaurants/open/'),
  getByCity: (city) => api.get(`/restaurants/by_city/?city=${city}`),
};

// Menu items endpoints
export const menuAPI = {
  list: () => api.get('/menu-items/'),
  getByRestaurant: (restaurantId) =>
    api.get(`/menu-items/by_restaurant/?restaurant_id=${restaurantId}`),
  getByCategory: (categoryId) =>
    api.get(`/menu-items/by_category/?category_id=${categoryId}`),
};

// Cart endpoints
export const cartAPI = {
  getCart: () => api.get('/carts/my_cart/'),
  addItem: (data) => api.post('/carts/add_item/', data),
  updateItem: (data) => api.post('/carts/update_item/', data),
  removeItem: (data) => api.post('/carts/remove_item/', data),
  clear: () => api.post('/carts/clear/', {}),
};

// Order endpoints
export const orderAPI = {
  list: () => api.get('/orders/'),
  get: (id) => api.get(`/orders/${id}/`),
  create: (data) => api.post('/orders/', data),
  cancel: (id) => api.post(`/orders/${id}/cancel/`, {}),
  updateStatus: (id, data) => api.post(`/orders/${id}/update_status/`, data),
};

// User endpoints
export const userAPI = {
  getProfile: () => api.get('/users/me/'),
  updateProfile: (data) => api.put('/users/update_profile/', data),
};

export default api;
