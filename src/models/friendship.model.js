import mongoose from 'mongoose';

const friendshipSchema = new mongoose.Schema(
  {
    users: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
      ],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 2 && !arr[0].equals(arr[1]),
        message: 'Friendship must contain exactly two distinct users.',
      },
    },
    // Canonical sorted key "<minUserId>_<maxUserId>" to guarantee uniqueness regardless of order.
    pairKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

friendshipSchema.index({ users: 1 });

/**
 * Generates a deterministic pairKey for two user IDs.
 * @param {string|mongoose.Types.ObjectId} userA
 * @param {string|mongoose.Types.ObjectId} userB
 */
export function buildPairKey(userA, userB) {
  return [String(userA), String(userB)].sort().join('_');
}

export const Friendship = mongoose.model('Friendship', friendshipSchema);
