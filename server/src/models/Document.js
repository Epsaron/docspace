import mongoose from 'mongoose';
import { createEmptyTipTapDoc } from '../utils/tiptap.js';

const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
      default: 'Untitled Document',
      minlength: [1, 'Document title cannot be empty'],
      maxlength: [200, 'Document title cannot exceed 200 characters'],
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: createEmptyTipTapDoc,
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Document owner is required'],
      index: true,
    },
    lastEditedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isTrashed: {
      type: Boolean,
      default: false,
      index: true,
    },
    trashedAt: {
      type: Date,
      default: null,
    },
    preview: {
      type: String,
      default: '',
      maxlength: 200,
    },
    wordCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    sourceFile: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    minimize: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

documentSchema.index({ owner: 1, isTrashed: 1, updatedAt: -1 });
documentSchema.index({ title: 'text' });

export const Document = mongoose.model('Document', documentSchema);
