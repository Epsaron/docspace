import request from 'supertest';
import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { setupTestDB, clearTestDB, teardownTestDB } from './setup.js';

let app;

async function createUser() {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Importer',
    email: 'importer@example.com',
    password: 'Password123!',
  });
  return res.body.data.token;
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

describe('Document Import API', () => {
  it('imports a .md file into structured TipTap JSON', async () => {
    const token = await createUser();
    const md = '# Release Notes\n\nShipped **sharing** and *import*.\n\n- Item one\n- Item two\n';

    const res = await request(app)
      .post('/api/documents/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from(md, 'utf8'), {
        filename: 'release_notes.md',
        contentType: 'text/markdown',
      });

    expect(res.status).toBe(201);
    const doc = res.body.data.document;
    expect(doc.title).toBe('release notes');
    expect(doc.content.type).toBe('doc');
    expect(doc.content.content[0].type).toBe('heading');
    expect(doc.content.content[2].type).toBe('bulletList');
  });

  it('imports a .txt file', async () => {
    const token = await createUser();
    const res = await request(app)
      .post('/api/documents/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('Hello world\nSecond line', 'utf8'), {
        filename: 'meeting-notes.txt',
        contentType: 'text/plain',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.document.title).toBe('meeting notes');
    expect(res.body.data.document.wordCount).toBe(4);
  });

  it('rejects unsupported file types like .pdf or .docx', async () => {
    const token = await createUser();
    const res = await request(app)
      .post('/api/documents/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('fake pdf', 'utf8'), {
        filename: 'document.pdf',
        contentType: 'application/pdf',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
