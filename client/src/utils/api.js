import axios from 'axios';
import DOMPurify from 'dompurify';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 10000, // 10 second timeout
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }


    if (config.data) {
      config.data = sanitizeRequestData(config.data);
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {

    return {
      ...response,
      data: response.data,
      status: response.status
    };
  },
  (error) => {

    if (!error.response) {
      return Promise.reject({
        message: 'Network error. Please check your connection.',
        isNetworkError: true
      });
    }
    switch (error.response.status) {
      case 401:
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        window.location.href = '/login?session_expired=true';
        break;
      case 403:
        return Promise.reject({
          message: 'You are not authorized to perform this action.',
          status: 403
        });
      case 404:
        return Promise.reject({
          message: 'The requested resource was not found.',
          status: 404
        });
      case 500:
        return Promise.reject({
          message: 'A server error occurred. Please try again later.',
          status: 500
        });
      default:
        return Promise.reject({
          message: error.response.data?.message || 'An unexpected error occurred',
          status: error.response.status,
          data: error.response.data
        });
    }
  }
);

/**
 * Sanitizes request data to prevent XSS attacks
 * @param {Object} data - The request data to sanitize
 * @returns {Object} Sanitized data
 */
const sanitizeRequestData = (data) => {
  if (typeof data === 'object') {
    return Object.entries(data).reduce((acc, [key, value]) => {
      if (typeof value === 'string') {
        acc[key] = DOMPurify.sanitize(value.trim());
      } else {
        acc[key] = value;
      }
      return acc;
    }, {});
  }
  return data;
};

const API = {

  auth: {
    login: async (credentials) => {
      try {
        const response = await api.post('/auth/login', credentials);
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Authentication failed');
      }
    },
    register: async (userData) => {
      try {
        const response = await api.post('/auth/register', userData);
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Registration failed');
      }
    },
    getCurrentUser: async () => {
      try {
        const response = await api.get('/auth/me');
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to fetch user data');
      }
    },
    logout: () => {
      localStorage.removeItem('token');
      localStorage.removeItem('userId');
    }
  },

  // Item endpoints
  items: {
    create: async (itemData) => {
      try {
        const response = await api.post('/items', itemData);
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to create item');
      }
    },
    getAll: async (params = {}) => {
      try {
        const response = await api.get('/items', { params });
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to fetch items');
      }
    },
    getMyItems: async (params = {}) => {
      try {
        const response = await api.get('/items/my-items', { params });
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to fetch your items');
      }
    },
    getById: async (id) => {
      try {
        const response = await api.get(`/items/${id}`);
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Item not found');
      }
    },
    update: async (id, updates) => {
      try {
        const response = await api.put(`/items/${id}`, updates);
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to update item');
      }
    },
    delete: async (id) => {
      try {
        const response = await api.delete(`/items/${id}`);
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to delete item');
      }
    }
  },

  // Chat endpoints
  chat: {
    start: async (itemId) => {
      try {
        const response = await api.post('/chat/start', { itemId });
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to start chat');
      }
    },
    getByItemId: async (itemId) => {
      try {
        const response = await api.get(`/chat/${itemId}`);
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to fetch chat');
      }
    },
    sendMessage: async (chatId, content) => {
      try {
        const response = await api.post(`/chat/${chatId}/messages`, { content });
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to send message');
      }
    },
    getMessages: async (chatId) => {
      try {
        const response = await api.get(`/chat/${chatId}/messages`);
        return response.data;
      } catch (error) {
        throw new Error(error.message || 'Failed to fetch messages');
      }
    }
  }
};
export default API;

