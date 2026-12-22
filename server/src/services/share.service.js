import { Share } from '../models/Share.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatShareUser(user) {
  if (!user) return user;
  const plain = user.toObject ? user.toObject() : { ...user };
  return {
    _id: plain._id,
    name: plain.name,
    email: plain.email,
    username: plain.username || (plain.email ? plain.email.split('@')[0] : ''),
  };
}

function formatShare(share) {
  const plain = share.toObject ? share.toObject() : { ...share };
  return {
    ...plain,
    sharedWith: formatShareUser(plain.sharedWith),
    sharedBy: formatShareUser(plain.sharedBy),
  };
}

export async function shareDocument({ doc, ownerId, recipientId, email, permission }) {
  let recipient = null;

  if (recipientId) {
    recipient = await User.findById(recipientId).select('name email');
    if (!recipient) {
      throw ApiError.notFound('Selected user account was not found');
    }
  } else if (email) {
    const normalizedEmail = email.toLowerCase().trim();
    recipient = await User.findOne({ email: normalizedEmail }).select('name email');
    if (!recipient) {
      throw ApiError.notFound('No registered DocSpace user found with that email address');
    }
  } else {
    throw ApiError.badRequest('Please select a recipient to share this document with');
  }

  if (recipient._id.toString() === ownerId.toString()) {
    throw ApiError.badRequest('You are already the owner of this document');
  }

  const existing = await Share.findOne({
    document: doc._id,
    sharedWith: recipient._id,
  });

  if (existing) {
    throw ApiError.conflict(
      `This document is already shared with ${recipient.name}. Update their permission in the access list instead.`
    );
  }

  const share = await Share.create({
    document: doc._id,
    sharedBy: ownerId,
    sharedWith: recipient._id,
    permission,
  });

  await share.populate('sharedWith', 'name email');
  await share.populate('sharedBy', 'name email');

  return formatShare(share);
}

export async function listDocumentShares(documentId) {
  const shares = await Share.find({ document: documentId })
    .populate('sharedWith', 'name email')
    .populate('sharedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  return shares.map(formatShare);
}

export async function updateSharePermission({ documentId, shareId, permission }) {
  const share = await Share.findOneAndUpdate(
    { _id: shareId, document: documentId },
    { permission },
    { new: true, runValidators: true }
  )
    .populate('sharedWith', 'name email')
    .populate('sharedBy', 'name email');

  if (!share) {
    throw ApiError.notFound('Sharing record not found for this document');
  }

  return formatShare(share);
}

export async function revokeShare({ documentId, shareId }) {
  const share = await Share.findOneAndDelete({
    _id: shareId,
    document: documentId,
  });

  if (!share) {
    throw ApiError.notFound('Sharing record not found for this document');
  }

  return { revoked: true, shareId };
}

export async function listSharedWithMe(userId, { search } = {}) {
  const shares = await Share.find({ sharedWith: userId })
    .populate({
      path: 'document',
      match: {
        isTrashed: false,
        ...(search ? { title: { $regex: escapeRegex(search), $options: 'i' } } : {}),
      },
      populate: [
        { path: 'owner', select: 'name email' },
        { path: 'lastEditedBy', select: 'name email' },
      ],
    })
    .populate('sharedBy', 'name email')
    .sort({ updatedAt: -1 })
    .lean();

  return shares
    .filter((share) => Boolean(share.document))
    .map((share) => ({
      ...share.document,
      permission: share.permission,
      isOwner: false,
      shareId: share._id,
      sharedBy: share.sharedBy,
      sharedAt: share.createdAt,
    }));
}
