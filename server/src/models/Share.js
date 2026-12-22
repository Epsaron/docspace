import mongoose from 'mongoose';

const shareSchema = new mongoose.Schema(
  {
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: [true, 'Document reference is required'],
      index: true,
    },
    sharedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender reference is required'],
    },
    sharedWith: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient reference is required'],
      index: true,
    },
    permission: {
      type: String,
      enum: {
        values: ['viewer', 'editor'],
        message: 'Permission must be either viewer or editor',
      },
      required: [true, 'Permission is required'],
      default: 'viewer',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate share records for the same document and recipient
shareSchema.index({ document: 1, sharedWith: 1 }, { unique: true });

export const Share = mongoose.model('Share', shareSchema);
