import { getClerkClient } from '../config/clerk.js';
import { User } from '../models/user.model.js';

/**
 * Generates a unique fallback username from Clerk user data.
 * @param {object} clerkUser
 */
function buildFallbackUsername(clerkUser) {
  const base =
    clerkUser.username ||
    clerkUser.emailAddresses?.[0]?.emailAddress?.split('@')[0] ||
    `user_${clerkUser.id.slice(-8)}`;
  return base.toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40) || `user_${Date.now()}`;
}

/**
 * Finds or creates/synchronizes a MongoDB User document for a given Clerk user ID.
 * Keeps Clerk as the source of truth for authentication identity.
 * @param {string} clerkId
 */
export async function syncUserByClerkId(clerkId) {
  let user = await User.findOne({ clerkId });
  if (user) {
    return user;
  }

  const clerkClient = getClerkClient();
  const clerkUser = await clerkClient.users.getUser(clerkId);

  const primaryEmail =
    clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
    clerkUser.emailAddresses?.[0]?.emailAddress ||
    '';

  const fullName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim();
  let username = buildFallbackUsername(clerkUser);

  // Ensure username uniqueness if collision occurs
  const existingUsername = await User.exists({ username });
  if (existingUsername) {
    username = `${username.slice(0, 38)}_${clerkId.slice(-6).toLowerCase()}`;
  }

  user = await User.findOneAndUpdate(
    { clerkId },
    {
      $setOnInsert: {
        clerkId,
        username,
        fullName,
        email: primaryEmail,
        avatar: clerkUser.imageUrl || '',
        isActive: true,
      },
    },
    { new: true, upsert: true }
  );

  return user;
}

/**
 * Handles Clerk webhook user events (user.created, user.updated, user.deleted).
 * @param {string} eventType
 * @param {object} data
 */
export async function handleClerkWebhookEvent(eventType, data) {
  if (eventType === 'user.deleted') {
    await User.findOneAndUpdate({ clerkId: data.id }, { isActive: false });
    return;
  }

  if (eventType === 'user.created' || eventType === 'user.updated') {
    const primaryEmail =
      data.email_addresses?.find((e) => e.id === data.primary_email_address_id)?.email_address ||
      data.email_addresses?.[0]?.email_address ||
      '';
    const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ').trim();
    const username = (data.username || primaryEmail.split('@')[0] || `user_${data.id.slice(-8)}`)
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '')
      .slice(0, 50);

    await User.findOneAndUpdate(
      { clerkId: data.id },
      {
        $set: {
          email: primaryEmail,
          fullName,
          avatar: data.image_url || '',
          isActive: true,
        },
        $setOnInsert: {
          clerkId: data.id,
          username,
        },
      },
      { upsert: true, new: true }
    );
  }
}
