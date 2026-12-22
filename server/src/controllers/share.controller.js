import { asyncHandler } from '../utils/asyncHandler.js';
import * as shareService from '../services/share.service.js';

export const shareDocument = asyncHandler(async (req, res) => {
  const share = await shareService.shareDocument({
    doc: req.document,
    ownerId: req.user._id,
    recipientId: req.body.recipientId,
    email: req.body.email,
    permission: req.body.permission,
  });

  res.status(201).json({
    success: true,
    message: `Shared with ${share.sharedWith.name}`,
    data: { share },
  });
});

export const listShares = asyncHandler(async (req, res) => {
  const shares = await shareService.listDocumentShares(req.document._id);
  res.status(200).json({
    success: true,
    data: { shares },
  });
});

export const updateShare = asyncHandler(async (req, res) => {
  const share = await shareService.updateSharePermission({
    documentId: req.document._id,
    shareId: req.params.shareId,
    permission: req.body.permission,
  });

  res.status(200).json({
    success: true,
    message: 'Sharing permission updated',
    data: { share },
  });
});

export const deleteShare = asyncHandler(async (req, res) => {
  const result = await shareService.revokeShare({
    documentId: req.document._id,
    shareId: req.params.shareId,
  });

  res.status(200).json({
    success: true,
    message: 'Access revoked',
    data: result,
  });
});

export const listSharedWithMe = asyncHandler(async (req, res) => {
  const documents = await shareService.listSharedWithMe(req.user._id, req.query);
  res.status(200).json({
    success: true,
    data: { documents },
  });
});
