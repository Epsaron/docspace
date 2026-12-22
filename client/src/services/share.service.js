import api from './api.js';

export const shareService = {
  async list(documentId) {
    const { data } = await api.get(`/documents/${documentId}/shares`);
    return data.data.shares;
  },

  async share(documentId, { recipientId, email, permission }) {
    const payload = recipientId ? { recipientId, permission } : { email, permission };
    const { data } = await api.post(`/documents/${documentId}/share`, payload);
    return data.data.share;
  },

  async updatePermission(documentId, shareId, permission) {
    const { data } = await api.patch(`/documents/${documentId}/shares/${shareId}`, { permission });
    return data.data.share;
  },

  async revoke(documentId, shareId) {
    const { data } = await api.delete(`/documents/${documentId}/shares/${shareId}`);
    return data.data;
  },
};
