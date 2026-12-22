import { z } from 'zod';
import mongoose from 'mongoose';

const objectIdString = z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
  message: 'Invalid identifier format',
});

export const shareDocumentSchema = z.object({
  params: z.object({
    id: objectIdString,
  }),
  body: z
    .object({
      recipientId: objectIdString.optional(),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .email('Please provide a valid recipient email address')
        .optional(),
      permission: z.enum(['viewer', 'editor'], {
        errorMap: () => ({ message: 'Permission must be either "viewer" or "editor"' }),
      }),
    })
    .refine((data) => Boolean(data.recipientId || data.email), {
      message: 'Please select a registered user or provide a recipient email address',
    }),
});

export const updateShareSchema = z.object({
  params: z.object({
    id: objectIdString,
    shareId: objectIdString,
  }),
  body: z.object({
    permission: z.enum(['viewer', 'editor'], {
      errorMap: () => ({ message: 'Permission must be either "viewer" or "editor"' }),
    }),
  }),
});

export const deleteShareSchema = z.object({
  params: z.object({
    id: objectIdString,
    shareId: objectIdString,
  }),
});
