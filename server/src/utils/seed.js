/**
 * Optional seed script to create demo accounts and sample documents in MongoDB.
 * Usage: npm --prefix server run seed
 * Requires MONGODB_URI in server/.env
 */
import { loadEnv } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Document } from '../models/Document.js';
import { Share } from '../models/Share.js';
import { extractPlainText, countWords } from './tiptap.js';

const DEMO_USERS = [
  { name: 'Alex Morgan', email: 'alex@docspace.dev', password: 'Password123!' },
  { name: 'Maya Chen', email: 'maya@docspace.dev', password: 'Password123!' },
  { name: 'Jordan Rivera', email: 'jordan@docspace.dev', password: 'Password123!' },
];

async function upsertUser(data) {
  let user = await User.findOne({ email: data.email });
  if (!user) {
    user = await User.create(data);
    console.log(`Created user: ${user.email}`);
  } else {
    console.log(`User already exists: ${user.email}`);
  }
  return user;
}

async function seed() {
  const env = loadEnv();
  await connectDB(env.MONGODB_URI);

  const [alex, maya, jordan] = await Promise.all(DEMO_USERS.map(upsertUser));

  const specContent = {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Q1 Product Roadmap' }] },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Focus on ' },
          { type: 'text', text: 'collaborative editing reliability', marks: [{ type: 'bold' }] },
          { type: 'text', text: ', workspace clarity, and sharing controls.' },
        ],
      },
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Key Milestones' }] },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ship role-based sharing (Owner / Editor / Viewer)' }] }],
          },
          {
            type: 'listItem',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Launch Markdown & plain text document import' }] }],
          },
          {
            type: 'listItem',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Improve autosave error recovery' }] }],
          },
        ],
      },
      {
        type: 'blockquote',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Clarity and speed beat feature bloat every time.' }],
          },
        ],
      },
    ],
  };

  let roadmapDoc = await Document.findOne({ owner: alex._id, title: 'Q1 Product Roadmap' });
  if (!roadmapDoc) {
    roadmapDoc = await Document.create({
      title: 'Q1 Product Roadmap',
      content: specContent,
      owner: alex._id,
      lastEditedBy: alex._id,
      preview: extractPlainText(specContent),
      wordCount: countWords(specContent),
    });
    console.log('Created sample document: Q1 Product Roadmap');
  }

  await Share.updateOne(
    { document: roadmapDoc._id, sharedWith: maya._id },
    { $setOnInsert: { sharedBy: alex._id, permission: 'editor' } },
    { upsert: true }
  );

  await Share.updateOne(
    { document: roadmapDoc._id, sharedWith: jordan._id },
    { $setOnInsert: { sharedBy: alex._id, permission: 'viewer' } },
    { upsert: true }
  );

  console.log('Seed complete.');
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
