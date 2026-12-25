import mongoose from 'mongoose';
import { CONVERSATION_TYPE } from '../utils/constants.js';

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: Object.values(CONVERSATION_TYPE),
      required: true,
      index: true,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    // Canonical sorted key for direct conversations to enforce uniqueness per pair.
    directPairKey: {
      type: String,
      sparse: true,
      unique: true,
    },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      default: null,
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

conversationSchema.index({ participants: 1, lastActivityAt: -1 });
conversationSchema.index({ group: 1 }, { sparse: true });

export const Conversation = mongoose.model('Conversation', conversationSchema);
