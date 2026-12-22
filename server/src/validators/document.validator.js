import { z } from 'zod';
import mongoose from 'mongoose';
import { isValidTipTapDoc } from '../utils/tiptap.js';

const objectIdString = z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
  message: 'Invalid identifier format',
});

const tiptapContentSchema = z
  .any()
  .refine((val) => val === undefined || isValidTipTapDoc(val), {
    message: 'Document content must be a valid TipTap JSON object with type "doc"',
  });

export const documentIdParamSchema = z.object({
  params: z.object({
    id: objectIdString,
  }),
});

export const createDocumentSchema = z.object({
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(1, 'Title cannot be empty')
        .max(200, 'Title cannot exceed 200 characters')
        .optional(),
      content: tiptapContentSchema.optional(),
    })
    .default({}),
});

export const updateDocumentSchema = z.object({
  params: z.object({
    id: objectIdString,
  }),
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(1, 'Title cannot be empty')
        .max(200, 'Title cannot exceed 200 characters')
        .optional(),
      content: tiptapContentSchema.optional(),
    })
    .refine((data) => data.title !== undefined || data.content !== undefined, {
      message: 'At least one of title or content must be provided',
    }),
});

export const renameDocumentSchema = z.object({
  params: z.object({
    id: objectIdString,
  }),
  body: z.object({
    title: z
      .string({ required_error: 'Title is required' })
      .trim()
      .min(1, 'Title cannot be empty')
      .max(200, 'Title cannot exceed 200 characters'),
  }),
});

export const listDocumentsQuerySchema = z.object({
  query: z
    .object({
      search: z.string().trim().max(200).optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
      sort: z.enum(['updatedAt', 'createdAt', 'title']).optional(),
      order: z.enum(['asc', 'desc']).optional(),
    })
    .default({}),
});
