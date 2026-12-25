import mongoose from 'mongoose';
import { GROUP_ROLE } from '../utils/constants.js';

const groupMemberSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: Object.values(GROUP_ROLE),
      default: GROUP_ROLE.MEMBER,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    mutedUntil: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

groupMemberSchema.index({ group: 1, user: 1 }, { unique: true });

export const GroupMember = mongoose.model('GroupMember', groupMemberSchema);
