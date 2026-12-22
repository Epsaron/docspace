import mongoose from 'mongoose';
import { Document } from '../models/Document.js';
import { Share } from '../models/Share.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Resolves the document and the requesting user's effective role:
 * 'owner' | 'editor' | 'viewer'.
 * Strictly enforces authorization on the backend so changing IDs in URLs
 * can never leak or mutate private documents.
 */
export function requireDocumentAccess(allowedRoles = ['owner', 'editor', 'viewer'], options = {}) {
  const { allowTrashed = false } = options;

  return asyncHandler(async (req, _res, next) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest('Invalid document identifier');
    }

    const doc = await Document.findById(id)
      .populate('owner', 'name email')
      .populate('lastEditedBy', 'name email');

    if (!doc) {
      throw ApiError.notFound('Document not found');
    }

    const userId = req.user._id.toString();
    const ownerId = doc.owner._id ? doc.owner._id.toString() : doc.owner.toString();

    let role = null;
    if (ownerId === userId) {
      role = 'owner';
    } else {
      const share = await Share.findOne({
        document: doc._id,
        sharedWith: req.user._id,
      }).lean();
      if (share) {
        role = share.permission;
      }
    }

    if (!role) {
      throw ApiError.forbidden('You do not have access to this document');
    }

    if (doc.isTrashed && !allowTrashed) {
      // Trashed documents are hidden from non-owners and normal reads/edits
      throw ApiError.notFound('Document not found or has been moved to Trash');
    }

    if (!allowedRoles.includes(role)) {
      if (role === 'viewer') {
        throw ApiError.forbidden('Viewers have read-only access to this document');
      }
      if (allowedRoles.length === 1 && allowedRoles[0] === 'owner') {
        throw ApiError.forbidden('Only the document owner can perform this action');
      }
      throw ApiError.forbidden('You do not have permission to perform this action');
    }

    req.document = doc;
    req.documentRole = role;
    next();
  });
}
