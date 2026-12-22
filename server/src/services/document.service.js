import { Document } from '../models/Document.js';
import { Share } from '../models/Share.js';
import { ApiError } from '../utils/ApiError.js';
import {
  createEmptyTipTapDoc,
  extractPlainText,
  countWords,
} from '../utils/tiptap.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeDocument(doc, role, extras = {}) {
  const plain = doc.toObject ? doc.toObject() : { ...doc };
  delete plain.__v;
  return {
    ...plain,
    permission: role,
    isOwner: role === 'owner',
    ...extras,
  };
}

export async function createDocument({ ownerId, title, content, sourceFile = null }) {
  const docContent = content || createEmptyTipTapDoc();
  const doc = await Document.create({
    title: title?.trim() || 'Untitled Document',
    content: docContent,
    owner: ownerId,
    lastEditedBy: ownerId,
    preview: extractPlainText(docContent),
    wordCount: countWords(docContent),
    sourceFile,
  });

  await doc.populate('owner', 'name email');
  await doc.populate('lastEditedBy', 'name email');
  return serializeDocument(doc, 'owner', { sharedCount: 0 });
}

export async function listOwnedDocuments(ownerId, { search, sort = 'updatedAt', order = 'desc', limit = 100 } = {}) {
  const filter = {
    owner: ownerId,
    isTrashed: false,
  };

  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: 'i' };
  }

  const sortDirection = order === 'asc' ? 1 : -1;
  const sortField = ['updatedAt', 'createdAt', 'title'].includes(sort) ? sort : 'updatedAt';

  const docs = await Document.find(filter)
    .populate('owner', 'name email')
    .populate('lastEditedBy', 'name email')
    .sort({ [sortField]: sortDirection })
    .limit(Math.min(limit, 100))
    .lean();

  const docIds = docs.map((d) => d._id);
  const shareCounts = await Share.aggregate([
    { $match: { document: { $in: docIds } } },
    { $group: { _id: '$document', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(shareCounts.map((s) => [s._id.toString(), s.count]));

  return docs.map((d) =>
    serializeDocument(d, 'owner', {
      sharedCount: countMap.get(d._id.toString()) || 0,
    })
  );
}

export async function listTrashedDocuments(ownerId, { search } = {}) {
  const filter = {
    owner: ownerId,
    isTrashed: true,
  };

  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: 'i' };
  }

  const docs = await Document.find(filter)
    .populate('owner', 'name email')
    .populate('lastEditedBy', 'name email')
    .sort({ trashedAt: -1, updatedAt: -1 })
    .lean();

  return docs.map((d) => serializeDocument(d, 'owner'));
}

export async function listRecentDocuments(userId, { limit = 12 } = {}) {
  const ownedDocs = await Document.find({ owner: userId, isTrashed: false })
    .populate('owner', 'name email')
    .populate('lastEditedBy', 'name email')
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean();

  const shares = await Share.find({ sharedWith: userId })
    .populate({
      path: 'document',
      match: { isTrashed: false },
      populate: [
        { path: 'owner', select: 'name email' },
        { path: 'lastEditedBy', select: 'name email' },
      ],
    })
    .lean();

  const sharedDocs = shares
    .filter((s) => s.document)
    .map((s) =>
      serializeDocument(s.document, s.permission, {
        shareId: s._id,
        sharedAt: s.createdAt,
      })
    );

  const combined = [
    ...ownedDocs.map((d) => serializeDocument(d, 'owner')),
    ...sharedDocs,
  ];

  combined.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  return combined.slice(0, limit);
}

export async function getDocumentDetails(doc, role) {
  const sharedCount = role === 'owner' ? await Share.countDocuments({ document: doc._id }) : undefined;
  return serializeDocument(doc, role, sharedCount !== undefined ? { sharedCount } : {});
}

export async function updateDocument(doc, role, userId, { title, content }) {
  // Only owners can rename documents; editors may edit content only
  if (title !== undefined) {
    if (role !== 'owner' && title.trim() !== doc.title) {
      throw ApiError.forbidden('Only the document owner can rename this document');
    }
    if (role === 'owner') {
      doc.title = title.trim();
    }
  }

  if (content !== undefined) {
    doc.content = content;
    doc.markModified('content');
    doc.preview = extractPlainText(content);
    doc.wordCount = countWords(content);
  }

  doc.lastEditedBy = userId;
  await doc.save();
  await doc.populate('owner', 'name email');
  await doc.populate('lastEditedBy', 'name email');

  return serializeDocument(doc, role);
}

export async function renameDocument(doc, role, userId, title) {
  if (role !== 'owner') {
    throw ApiError.forbidden('Only the document owner can rename this document');
  }
  doc.title = title.trim();
  doc.lastEditedBy = userId;
  await doc.save();
  await doc.populate('owner', 'name email');
  await doc.populate('lastEditedBy', 'name email');
  return serializeDocument(doc, role);
}

export async function deleteDocument(doc, { permanent = false } = {}) {
  if (permanent || doc.isTrashed) {
    // Cascade delete all share records first so no orphaned shares remain
    await Share.deleteMany({ document: doc._id });
    await Document.deleteOne({ _id: doc._id });
    return { deleted: true, permanent: true, id: doc._id };
  }

  doc.isTrashed = true;
  doc.trashedAt = new Date();
  await doc.save();
  return { deleted: true, permanent: false, id: doc._id, trashedAt: doc.trashedAt };
}

export async function restoreDocument(doc) {
  if (!doc.isTrashed) {
    return serializeDocument(doc, 'owner');
  }
  doc.isTrashed = false;
  doc.trashedAt = null;
  await doc.save();
  await doc.populate('owner', 'name email');
  await doc.populate('lastEditedBy', 'name email');
  return serializeDocument(doc, 'owner');
}

export async function emptyTrash(ownerId) {
  const trashedDocs = await Document.find({ owner: ownerId, isTrashed: true })
    .select('_id')
    .lean();
  const ids = trashedDocs.map((d) => d._id);

  if (ids.length === 0) {
    return { deletedCount: 0 };
  }

  await Share.deleteMany({ document: { $in: ids } });
  const result = await Document.deleteMany({ _id: { $in: ids } });
  return { deletedCount: result.deletedCount || 0 };
}
