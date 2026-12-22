import { Router } from 'express';
import * as documentController from '../controllers/document.controller.js';
import * as shareController from '../controllers/share.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDocumentAccess } from '../middleware/documentAuth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { uploadDocumentFile } from '../middleware/upload.middleware.js';
import {
  createDocumentSchema,
  updateDocumentSchema,
  renameDocumentSchema,
  documentIdParamSchema,
  listDocumentsQuerySchema,
} from '../validators/document.validator.js';
import {
  shareDocumentSchema,
  updateShareSchema,
  deleteShareSchema,
} from '../validators/share.validator.js';

const router = Router();

// All document routes require authentication
router.use(authenticate);

// Collection & static routes MUST be registered before /:id
router.get('/shared-with-me', validate(listDocumentsQuerySchema), shareController.listSharedWithMe);
router.get('/recent', validate(listDocumentsQuerySchema), documentController.listRecent);
router.get('/trash', validate(listDocumentsQuerySchema), documentController.listTrash);
router.delete('/trash', documentController.emptyTrash);
router.post('/import', uploadDocumentFile, documentController.importDocument);

// Core document CRUD
router.post('/', validate(createDocumentSchema), documentController.createDocument);
router.get('/', validate(listDocumentsQuerySchema), documentController.listDocuments);

router.get(
  '/:id',
  validate(documentIdParamSchema),
  requireDocumentAccess(['owner', 'editor', 'viewer']),
  documentController.getDocument
);

router.put(
  '/:id',
  validate(updateDocumentSchema),
  requireDocumentAccess(['owner', 'editor']),
  documentController.updateDocument
);

router.patch(
  '/:id/rename',
  validate(renameDocumentSchema),
  requireDocumentAccess(['owner']),
  documentController.renameDocument
);

router.patch(
  '/:id/restore',
  validate(documentIdParamSchema),
  requireDocumentAccess(['owner'], { allowTrashed: true }),
  documentController.restoreDocument
);

router.delete(
  '/:id',
  validate(documentIdParamSchema),
  requireDocumentAccess(['owner'], { allowTrashed: true }),
  documentController.deleteDocument
);

// Document sharing (owner only)
router.post(
  '/:id/share',
  validate(shareDocumentSchema),
  requireDocumentAccess(['owner']),
  shareController.shareDocument
);

router.get(
  '/:id/shares',
  validate(documentIdParamSchema),
  requireDocumentAccess(['owner']),
  shareController.listShares
);

router.patch(
  '/:id/shares/:shareId',
  validate(updateShareSchema),
  requireDocumentAccess(['owner']),
  shareController.updateShare
);

router.delete(
  '/:id/shares/:shareId',
  validate(deleteShareSchema),
  requireDocumentAccess(['owner']),
  shareController.deleteShare
);

export default router;
