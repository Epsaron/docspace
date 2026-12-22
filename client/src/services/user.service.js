import api from './api.js';

export const userService = {
  async listEligible(params = {}) {
    const { data } = await api.get('/users', { params });
    return data.data.users;
  },

  async search(query) {
    const { data } = await api.get('/users/search', { params: { q: query } });
    return data.data.users;
  },
};
