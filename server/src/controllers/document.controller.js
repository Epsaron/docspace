import { asyncHandler } from '../utils/asyncHandler.js';
import * as documentService from '../services/document.service.js';
import { importDocumentFromFile } from '../services/import.service.js';

export const createDocument = asyncHandler(async (req, res) => {
  const doc = await documentService.createDocument({
    ownerId: req.user._id,
    title: req.body.title,
    content: req.body.content,
  });

  res.status(201).json({
    success: true,
    message: 'Document created',
    data: { document: doc },
  });
});

export const importDocument = asyncHandler(async (req, res) => {
  const doc = await importDocumentFromFile({
    file: req.file,
    ownerId: req.user._id,
    customTitle: req.body?.title,
  });

  res.status(201).json({
    success: true,
    message: 'Document imported successfully',
    data: { document: doc },
  });
});

export const listDocuments = asyncHandler(async (req, res) => {
  const documents = await documentService.listOwnedDocuments(req.user._id, req.query);
  res.status(200).json({
    success: true,
    data: { documents },
  });
});

export const listRecent = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) || 12;
  const documents = await documentService.listRecentDocuments(req.user._id, { limit });
  res.status(200).json({
    success: true,
    data: { documents },
  });
});

export const listTrash = asyncHandler(async (req, res) => {
  const documents = await documentService.listTrashedDocuments(req.user._id, req.query);
  res.status(200).json({
    success: true,
    data: { documents },
  });
});

export const getDocument = asyncHandler(async (req, res) => {
  const doc = await documentService.getDocumentDetails(req.document, req.documentRole);
  res.status(200).json({
    success: true,
    data: { document: doc },
  });
});

export const updateDocument = asyncHandler(async (req, res) => {
  const doc = await documentService.updateDocument(
    req.document,
    req.documentRole,
    req.user._id,
    req.body
  );

  res.status(200).json({
    success: true,
    message: 'Document saved',
    data: { document: doc },
  });
});

export const renameDocument = asyncHandler(async (req, res) => {
  const doc = await documentService.renameDocument(
    req.document,
    req.documentRole,
    req.user._id,
    req.body.title
  );

  res.status(200).json({
    success: true,
    message: 'Document renamed',
    data: { document: doc },
  });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const permanent = req.query.permanent === 'true';
  const result = await documentService.deleteDocument(req.document, { permanent });

  res.status(200).json({
    success: true,
    message: result.permanent ? 'Document permanently deleted' : 'Document moved to trash',
    data: result,
  });
});

export const restoreDocument = asyncHandler(async (req, res) => {
  const doc = await documentService.restoreDocument(req.document);
  res.status(200).json({
    success: true,
    message: 'Document restored from trash',
    data: { document: doc },
  });
});

export const emptyTrash = asyncHandler(async (req, res) => {
  const result = await documentService.emptyTrash(req.user._id);
  res.status(200).json({
    success: true,
    message: `Permanently deleted ${result.deletedCount} document${result.deletedCount === 1 ? '' : 's'}`,
    data: result,
  });
});
