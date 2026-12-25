import { AISummary } from '../../models/ai-summary.model.js';
import { Message } from '../../models/message.model.js';
import { MESSAGE_TYPE } from '../../utils/constants.js';

export const summaryRepository = {
  async fetchMessagesForSummary(conversationId, { limit = 100, since, fromMessageId, toMessageId }) {
    const filter = {
      conversation: conversationId,
      deletedAt: null,
      type: { $in: [MESSAGE_TYPE.TEXT, MESSAGE_TYPE.IMAGE, MESSAGE_TYPE.FILE] },
      content: { $ne: '' },
    };

    if (since) {
      filter.createdAt = { $gte: new Date(since) };
    }
    if (fromMessageId || toMessageId) {
      filter._id = {};
      if (fromMessageId) filter._id.$gte = fromMessageId;
      if (toMessageId) filter._id.$lte = toMessageId;
    }

    const messages = await Message.find(filter)
      .populate('sender', 'username fullName')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return messages.reverse();
  },

  createSummary(data) {
    return AISummary.create(data);
  },

  async listByGroup(groupId, { skip, limit }) {
    const filter = { group: groupId };
    const [summaries, total] = await Promise.all([
      AISummary.find(filter)
        .populate('generatedBy', 'username fullName avatar')
        .sort({ generatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AISummary.countDocuments(filter),
    ]);
    return { summaries, total };
  },

  findByIdInGroup(summaryId, groupId) {
    return AISummary.findOne({ _id: summaryId, group: groupId })
      .populate('generatedBy', 'username fullName avatar')
      .lean();
  },

  findDocByIdInGroup(summaryId, groupId) {
    return AISummary.findOne({ _id: summaryId, group: groupId });
  },
};
