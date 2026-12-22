import path from 'path';
import { ApiError } from '../utils/ApiError.js';
import { convertTextToTipTapDoc } from '../utils/tiptap.js';
import { createDocument } from './document.service.js';

function sanitizeTitleFromFilename(filename) {
  const base = path.basename(filename, path.extname(filename));
  const cleaned = base.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return (cleaned || 'Imported Document').slice(0, 200);
}

export async function importDocumentFromFile({ file, ownerId, customTitle }) {
  if (!file) {
    throw ApiError.badRequest('Please select a .txt or .md file to import');
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ext !== '.txt' && ext !== '.md') {
    throw ApiError.badRequest('Unsupported file type. Only .txt and .md files are supported.');
  }

  if (!file.buffer || file.buffer.length === 0) {
    throw ApiError.badRequest('The uploaded file is empty.');
  }

  // Basic binary guard: reject files containing null bytes
  if (file.buffer.includes(0x00)) {
    throw ApiError.badRequest('The uploaded file does not appear to be valid UTF-8 text.');
  }

  const rawText = file.buffer.toString('utf8');
  if (!rawText.trim()) {
    throw ApiError.badRequest('The uploaded file contains only whitespace.');
  }

  const title = customTitle?.trim() || sanitizeTitleFromFilename(file.originalname);
  const content = convertTextToTipTapDoc(rawText, ext);

  return createDocument({
    ownerId,
    title,
    content,
    sourceFile: file.originalname,
  });
}
