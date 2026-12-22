import request from 'supertest';
import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { setupTestDB, clearTestDB, teardownTestDB } from './setup.js';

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

describe('Documents CRUD & Authorization API', () => {
  it('creates, retrieves, updates, renames, and persists TipTap JSON documents', async () => {
    const alice = await createUser('Alice', 'alice@example.com');

    // Create blank document
    const created = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ title: 'Project Spec' });

    expect(created.status).toBe(201);
    const docId = created.body.data.document._id;
    expect(created.body.data.document.title).toBe('Project Spec');
    expect(created.body.data.document.permission).toBe('owner');
    expect(created.body.data.document.content.type).toBe('doc');

    // Update content with TipTap JSON
    const richContent = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Architecture' }] },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Bold statement', marks: [{ type: 'bold' }] }],
        },
      ],
    };

    const updated = await request(app)
      .put(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ content: richContent });

    expect(updated.status).toBe(200);
    expect(updated.body.data.document.content).toEqual(richContent);
    expect(updated.body.data.document.wordCount).toBe(3);

    // Rename document
    const renamed = await request(app)
      .patch(`/api/documents/${docId}/rename`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ title: 'Updated Project Spec' });

    expect(renamed.status).toBe(200);
    expect(renamed.body.data.document.title).toBe('Updated Project Spec');

    // Reopen and verify persistence
    const fetched = await request(app)
      .get(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${alice.token}`);

    expect(fetched.status).toBe(200);
    expect(fetched.body.data.document.title).toBe('Updated Project Spec');
    expect(fetched.body.data.document.content).toEqual(richContent);

    // Search by title
    const search = await request(app)
      .get('/api/documents?search=Updated')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(search.status).toBe(200);
    expect(search.body.data.documents).toHaveLength(1);
  });

  it('prevents unauthorized users from accessing private documents', async () => {
    const alice = await createUser('Alice', 'alice@example.com');
    const eve = await createUser('Eve', 'eve@example.com');

    const created = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ title: 'Private Notes' });
    const docId = created.body.data.document._id;

    const readAttempt = await request(app)
      .get(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${eve.token}`);
    expect(readAttempt.status).toBe(403);

    const editAttempt = await request(app)
      .put(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${eve.token}`)
      .send({ title: 'Hacked' });
    expect(editAttempt.status).toBe(403);

    const deleteAttempt = await request(app)
      .delete(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${eve.token}`);
    expect(deleteAttempt.status).toBe(403);
  });

  it('moves deleted documents to trash, supports restore, and permanently deletes', async () => {
    const alice = await createUser('Alice', 'alice@example.com');

    const created = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ title: 'Disposable Doc' });
    const docId = created.body.data.document._id;

    // Soft delete -> Trash
    const trashed = await request(app)
      .delete(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(trashed.status).toBe(200);
    expect(trashed.body.data.permanent).toBe(false);

    // Hidden from normal list and GET
    const listAfterTrash = await request(app)
      .get('/api/documents')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(listAfterTrash.body.data.documents).toHaveLength(0);

    const getTrashed = await request(app)
      .get(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(getTrashed.status).toBe(404);

    // Present in Trash
    const trashList = await request(app)
      .get('/api/documents/trash')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(trashList.body.data.documents).toHaveLength(1);

    // Restore
    const restored = await request(app)
      .patch(`/api/documents/${docId}/restore`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(restored.status).toBe(200);

    // Permanent delete
    const perm = await request(app)
      .delete(`/api/documents/${docId}?permanent=true`)
      .set('Authorization', `Bearer ${alice.token}`);
    expect(perm.status).toBe(200);
    expect(perm.body.data.permanent).toBe(true);
  });

  it('returns 400 for malformed document IDs', async () => {
    const alice = await createUser('Alice', 'alice@example.com');
    const res = await request(app)
      .get('/api/documents/not-a-valid-id')
      .set('Authorization', `Bearer ${alice.token}`);
    expect(res.status).toBe(400);
  });
});
