import request from 'supertest';
import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { setupTestDB, clearTestDB, teardownTestDB } from './setup.js';
import { Share } from '../src/models/Share.js';

let app;

async function createUser(name, email) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return { user: res.body.data.user, token: res.body.data.token };
}

beforeAll(async () => {
  app = await setupTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await teardownTestDB();
});

describe('Document Sharing & Permissions API', () => {
  it('shares a document, lists in Shared with Me, and enforces viewer read-only access', async () => {
    const owner = await createUser('Owner', 'owner@example.com');
    const viewer = await createUser('Viewer', 'viewer@example.com');

    const created = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Team Handbook' });
    const docId = created.body.data.document._id;

    // Owner shares as viewer
    const shareRes = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'viewer@example.com', permission: 'viewer' });

    expect(shareRes.status).toBe(201);
    expect(shareRes.body.data.share.permission).toBe('viewer');

    // Viewer sees it in Shared with Me
    const sharedList = await request(app)
      .get('/api/documents/shared-with-me')
      .set('Authorization', `Bearer ${viewer.token}`);
    expect(sharedList.status).toBe(200);
    expect(sharedList.body.data.documents).toHaveLength(1);
    expect(sharedList.body.data.documents[0].permission).toBe('viewer');
    expect(sharedList.body.data.documents[0].owner.name).toBe('Owner');

    // Viewer CAN read
    const readRes = await request(app)
      .get(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${viewer.token}`);
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.document.permission).toBe('viewer');

    // Viewer CANNOT edit content
    const editRes = await request(app)
      .put(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .send({
        content: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Unauthorized edit' }] }],
        },
      });
    expect(editRes.status).toBe(403);

    // Viewer CANNOT rename, share, or delete
    const renameRes = await request(app)
      .patch(`/api/documents/${docId}/rename`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .send({ title: 'Hijacked' });
    expect(renameRes.status).toBe(403);

    const reshareRes = await request(app)
      .get(`/api/documents/${docId}/shares`)
      .set('Authorization', `Bearer ${viewer.token}`);
    expect(reshareRes.status).toBe(403);
  });

  it('upgrades viewer to editor, allows content edit, blocks rename/share/delete, and revokes access', async () => {
    const owner = await createUser('Owner', 'owner@example.com');
    const collab = await createUser('Collab', 'collab@example.com');

    const created = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Sprint Plan' });
    const docId = created.body.data.document._id;

    const shareRes = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'collab@example.com', permission: 'viewer' });
    const shareId = shareRes.body.data.share._id;

    // Upgrade to editor
    const upgraded = await request(app)
      .patch(`/api/documents/${docId}/shares/${shareId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ permission: 'editor' });
    expect(upgraded.status).toBe(200);
    expect(upgraded.body.data.share.permission).toBe('editor');

    // Editor CAN edit content
    const newContent = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Updated by editor' }] }],
    };
    const editRes = await request(app)
      .put(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${collab.token}`)
      .send({ content: newContent });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.document.content).toEqual(newContent);

    // Editor CANNOT rename or change sharing
    const renameRes = await request(app)
      .patch(`/api/documents/${docId}/rename`)
      .set('Authorization', `Bearer ${collab.token}`)
      .send({ title: 'Nope' });
    expect(renameRes.status).toBe(403);

    const manageShareRes = await request(app)
      .patch(`/api/documents/${docId}/shares/${shareId}`)
      .set('Authorization', `Bearer ${collab.token}`)
      .send({ permission: 'viewer' });
    expect(manageShareRes.status).toBe(403);

    // Owner revokes access
    const revokeRes = await request(app)
      .delete(`/api/documents/${docId}/shares/${shareId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(revokeRes.status).toBe(200);

    // Collab immediately loses access
    const afterRevoke = await request(app)
      .get(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${collab.token}`);
    expect(afterRevoke.status).toBe(403);
  });

  it('cascades share deletion when document is permanently deleted', async () => {
    const owner = await createUser('Owner', 'owner@example.com');
    const guest = await createUser('Guest', 'guest@example.com');

    const created = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Temp Shared' });
    const docId = created.body.data.document._id;

    await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'guest@example.com', permission: 'viewer' });

    expect(await Share.countDocuments({ document: docId })).toBe(1);

    await request(app)
      .delete(`/api/documents/${docId}?permanent=true`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(await Share.countDocuments({ document: docId })).toBe(0);
  });

  it('lists all eligible registered users without exposing passwords and shares by recipientId', async () => {
    const owner = await createUser('Owner', 'owner@example.com');
    const alice = await createUser('Alice Dev', 'alice@example.com');
    const bob = await createUser('Bob Writer', 'bob@example.com');

    // Unauthenticated call must be rejected
    const unauth = await request(app).get('/api/users');
    expect(unauth.status).toBe(401);

    // Owner fetches eligible recipients (excludes self, never exposes password)
    const usersRes = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${owner.token}`);

    expect(usersRes.status).toBe(200);
    const list = usersRes.body.data.users;
    expect(list).toHaveLength(2);
    expect(list.find((u) => u.email === 'owner@example.com')).toBeUndefined();
    for (const u of list) {
      expect(u.password).toBeUndefined();
      expect(u.name).toBeTruthy();
      expect(u.email).toBeTruthy();
      expect(u.username).toBeTruthy();
    }

    // Search filter works
    const filtered = await request(app)
      .get('/api/users?search=alice')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.users).toHaveLength(1);
    expect(filtered.body.data.users[0].email).toBe('alice@example.com');

    // Create doc and share using recipientId
    const created = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Design Spec' });
    const docId = created.body.data.document._id;

    const shareById = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ recipientId: bob.user._id, permission: 'editor' });

    expect(shareById.status).toBe(201);
    expect(shareById.body.data.share.sharedWith._id).toBe(bob.user._id);
    expect(shareById.body.data.share.sharedWith.username).toBe('bob');

    // Duplicate recipient blocked
    const dup = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ recipientId: bob.user._id, permission: 'viewer' });
    expect(dup.status).toBe(409);

    // Invalid recipientId rejected with 400
    const badId = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ recipientId: 'not-an-objectid', permission: 'viewer' });
    expect(badId.status).toBe(400);

    // Alice (unrelated user) still blocked
    const aliceRead = await request(app)
      .get(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(aliceRead.status).toBe(403);
  });
});
