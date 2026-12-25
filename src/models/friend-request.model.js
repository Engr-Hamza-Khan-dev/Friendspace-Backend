import mongoose from 'mongoose';
import { FRIEND_REQUEST_STATUS } from '../utils/constants.js';

const friendRequestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(FRIEND_REQUEST_STATUS),
      default: FRIEND_REQUEST_STATUS.PENDING,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate pending requests between the same sender and receiver.
friendRequestSchema.index(
  { sender: 1, receiver: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: FRIEND_REQUEST_STATUS.PENDING },
  }
);

friendRequestSchema.pre('validate', function preventSelfRequest(next) {
  if (this.sender && this.receiver && this.sender.equals(this.receiver)) {
    return next(new Error('Users cannot send friend requests to themselves.'));
  }
  return next();
});

export const FriendRequest = mongoose.model('FriendRequest', friendRequestSchema);
