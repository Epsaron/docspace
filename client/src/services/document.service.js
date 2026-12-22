import api from './api.js';

export const documentService = {
  async list(params = {}) {
    const { data } = await api.get('/documents', { params });
    return data.data.documents;
  },

  async listSharedWithMe(params = {}) {
    const { data } = await api.get('/documents/shared-with-me', { params });
    return data.data.documents;
  },

  async listRecent(limit = 8) {
    const { data } = await api.get('/documents/recent', { params: { limit } });
    return data.data.documents;
  },

  async listTrash(params = {}) {
    const { data } = await api.get('/documents/trash', { params });
    return data.data.documents;
  },

  async getById(id) {
    const { data } = await api.get(`/documents/${id}`);
    return data.data.document;
  },

  async create(payload = {}) {
    const { data } = await api.post('/documents', payload);
    return data.data.document;
  },

  async update(id, payload) {
    const { data } = await api.put(`/documents/${id}`, payload);
    return data.data.document;
  },

  async rename(id, title) {
    const { data } = await api.patch(`/documents/${id}/rename`, { title });
    return data.data.document;
  },

  async remove(id, { permanent = false } = {}) {
    const { data } = await api.delete(`/documents/${id}`, {
      params: permanent ? { permanent: 'true' } : undefined,
    });
    return data.data;
  },

  async restore(id) {
    const { data } = await api.patch(`/documents/${id}/restore`);
    return data.data.document;
  },

  async emptyTrash() {
    const { data } = await api.delete('/documents/trash');
    return data.data;
  },

  async importFile(file, title) {
    const formData = new FormData();
    formData.append('file', file);
    if (title?.trim()) {
      formData.append('title', title.trim());
    }
    const { data } = await api.post('/documents/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data.data.document;
  },
};
