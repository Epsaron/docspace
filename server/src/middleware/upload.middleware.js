import path from 'path';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { getEnv } from '../config/env.js';

const ALLOWED_EXTENSIONS = new Set(['.txt', '.md']);
const ALLOWED_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/x-markdown',
  'application/octet-stream', // Some OS/browsers report .md as octet-stream
]);

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      ApiError.badRequest('Unsupported file type. Only .txt and .md files are allowed.')
    );
  }

  if (file.mimetype && !ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      ApiError.badRequest('Unsupported file MIME type. Only plain text (.txt) and Markdown (.md) files are allowed.')
    );
  }

  return cb(null, true);
}

export function uploadDocumentFile(req, res, next) {
  const env = getEnv();
  const upload = multer({
    storage,
    fileFilter,
    limits: {
      fileSize: env.maxUploadBytes,
      files: 1,
    },
  }).single('file');

  upload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          ApiError.tooLarge(`File exceeds the maximum allowed size of ${env.MAX_UPLOAD_SIZE_MB} MB.`)
        );
      }
      return next(ApiError.badRequest(err.message));
    }
    return next(err);
  });
}
