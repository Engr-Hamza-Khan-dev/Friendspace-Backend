export const typeDefs = /* GraphQL */ `
  scalar JSON

  type Query {
    health: JSON!
    me: JSON!
    user(userId: ID!): JSON!
    searchUsers(q: String!, page: Int, limit: Int): JSON!
    friends(page: Int, limit: Int): JSON!
    receivedFriendRequests(page: Int, limit: Int): JSON!
    sentFriendRequests(page: Int, limit: Int): JSON!
    conversations(page: Int, limit: Int): JSON!
    conversation(conversationId: ID!): JSON!
    messages(conversationId: ID!, page: Int, limit: Int): JSON!
    groups(page: Int, limit: Int): JSON!
    group(groupId: ID!): JSON!
    groupMembers(groupId: ID!): JSON!
    summaries(groupId: ID!, page: Int, limit: Int): JSON!
    summary(groupId: ID!, summaryId: ID!): JSON!
    notifications(page: Int, limit: Int): JSON!
    realtimeAuth: JSON!
  }

  type Mutation {
    updateProfile(input: JSON!): JSON!
    sendFriendRequest(recipientId: ID!): JSON!
    acceptFriendRequest(requestId: ID!): JSON!
    rejectFriendRequest(requestId: ID!): JSON!
    cancelFriendRequest(requestId: ID!): JSON!
    removeFriend(friendId: ID!): JSON!
    createDirectConversation(recipientId: ID!): JSON!
    sendMessage(input: JSON!): JSON!
    editMessage(messageId: ID!, content: String!): JSON!
    deleteMessage(messageId: ID!, scope: String): JSON!
    addReaction(messageId: ID!, emoji: String!): JSON!
    removeReaction(messageId: ID!, emoji: String!): JSON!
    markMessageRead(messageId: ID!): JSON!
    markConversationRead(conversationId: ID!): JSON!
    createGroup(input: JSON!): JSON!
    updateGroup(groupId: ID!, input: JSON!): JSON!
    addGroupMember(groupId: ID!, userId: ID!): JSON!
    removeGroupMember(groupId: ID!, userId: ID!): JSON!
    leaveGroup(groupId: ID!): JSON!
    deleteGroup(groupId: ID!): JSON!
    generateSummary(groupId: ID!, messageLimit: Int): JSON!
    toggleActionItem(groupId: ID!, summaryId: ID!, itemId: ID!, completed: Boolean!): JSON!
    markAllNotificationsRead: JSON!
    uploadImage(dataUrl: String!, folder: String): JSON!
    markNotificationRead(notificationId: ID!): JSON!
  }
`;
