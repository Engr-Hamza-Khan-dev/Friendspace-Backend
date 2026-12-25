import { summaryRepository } from './summary.repository.js';
import { buildSummaryUserPrompt, SUMMARY_SYSTEM_PROMPT } from './summary.prompt.js';
import { grokSummaryResponseSchema } from './summary.validation.js';
import { Group } from '../../models/group.model.js';
import { callGrokChatCompletion } from '../../services/grok.service.js';
import { ablyService } from '../../services/ably.service.js';
import { grokConfig } from '../../config/grok.js';
import { AppError } from '../../utils/app-error.js';
import { ABLY_CHANNELS, ABLY_EVENTS } from '../../utils/constants.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

function normalizeSummaryLimit(options) {
  const rawLimit = options?.limit ?? options?.messageLimit;
  if (rawLimit === null || rawLimit === undefined || rawLimit === '') {
    return 100;
  }
  const parsed = Number(rawLimit);
  if (!Number.isFinite(parsed)) {
    return 100;
  }
  return Math.min(250, Math.max(1, Math.trunc(parsed)));
}

function parseAndValidateGrokJson(rawContent) {
  const normalized = String(rawContent ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(normalized);
  } catch {
    throw new AppError('Grok API returned invalid JSON.', 502);
  }

  const validated = grokSummaryResponseSchema.safeParse(parsed);
  if (!validated.success) {
    throw new AppError('Grok API response failed schema validation.', 502);
  }
  return validated.data;
}

export const summaryService = {
  async generateSummary(groupId, currentUser, options) {
    const group = await Group.findOne({ _id: groupId, isArchived: false }).lean();
    if (!group || !group.conversation) {
      throw new AppError('Group or associated conversation not found.', 404);
    }

    const limit = normalizeSummaryLimit(options);
    const messages = await summaryRepository.fetchMessagesForSummary(group.conversation, {
      ...(options || {}),
      limit,
    });
    if (messages.length === 0) {
      throw new AppError('No eligible messages found to summarize.', 400);
    }

    const formattedMessages = messages.map((m) => ({
      senderName: m.sender?.fullName || m.sender?.username || 'Member',
      content: m.content,
      createdAt: m.createdAt,
    }));

    let finalSummaryData;
    const chunkSize = grokConfig.maxMessagesPerChunk;

    if (formattedMessages.length <= chunkSize) {
      const raw = await callGrokChatCompletion({
        systemPrompt: SUMMARY_SYSTEM_PROMPT,
        userPrompt: buildSummaryUserPrompt(formattedMessages, group.name),
      });
      finalSummaryData = parseAndValidateGrokJson(raw);
    } else {
      // Hierarchical summarization for large message ranges
      const chunkSummaries = [];
      for (let i = 0; i < formattedMessages.length; i += chunkSize) {
        const chunk = formattedMessages.slice(i, i + chunkSize);
        const rawChunk = await callGrokChatCompletion({
          systemPrompt: SUMMARY_SYSTEM_PROMPT,
          userPrompt: buildSummaryUserPrompt(chunk, group.name),
        });
        const validatedChunk = parseAndValidateGrokJson(rawChunk);
        chunkSummaries.push({
          senderName: `Part ${Math.floor(i / chunkSize) + 1}`,
          content: `${validatedChunk.title}: ${validatedChunk.summary} Key points: ${validatedChunk.keyPoints.join('; ')}`,
          createdAt: chunk[chunk.length - 1].createdAt,
        });
      }

      const rawCombined = await callGrokChatCompletion({
        systemPrompt: SUMMARY_SYSTEM_PROMPT,
        userPrompt: buildSummaryUserPrompt(chunkSummaries, group.name),
      });
      finalSummaryData = parseAndValidateGrokJson(rawCombined);
    }

    const saved = await summaryRepository.createSummary({
      group: group._id,
      conversation: group.conversation,
      generatedBy: currentUser._id,
      title: finalSummaryData.title,
      summary: finalSummaryData.summary,
      keyPoints: finalSummaryData.keyPoints,
      decisions: finalSummaryData.decisions,
      actionItems: finalSummaryData.actionItems.map((item) => ({
        title: item.title,
        assignedTo: item.assignedTo || null,
        completed: false,
        completedAt: null,
      })),
      messageRange: {
        fromMessageId: messages[0]._id,
        toMessageId: messages[messages.length - 1]._id,
        fromTimestamp: messages[0].createdAt,
        toTimestamp: messages[messages.length - 1].createdAt,
      },
      messagesAnalyzed: messages.length,
      generatedAt: new Date(),
      model: grokConfig.model,
    });

    await ablyService.publish(ABLY_CHANNELS.group(groupId), ABLY_EVENTS.AI_SUMMARY_GENERATED, {
      summaryId: saved._id,
      groupId,
      title: saved.title,
      generatedBy: currentUser._id,
      generatedAt: saved.generatedAt,
    });

    return saved;
  },

  async listSummaries(groupId, query) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 10, maxLimit: 50 });
    const { summaries, total } = await summaryRepository.listByGroup(groupId, { skip, limit });
    return { summaries, meta: buildPaginationMeta(total, page, limit) };
  },

  async getSummaryById(groupId, summaryId) {
    const summary = await summaryRepository.findByIdInGroup(summaryId, groupId);
    if (!summary) {
      throw new AppError('AI summary not found.', 404);
    }
    return summary;
  },

  async updateActionItem(groupId, summaryId, actionItemId, completed) {
    const summary = await summaryRepository.findDocByIdInGroup(summaryId, groupId);
    if (!summary) {
      throw new AppError('AI summary not found.', 404);
    }

    const actionItem = summary.actionItems.id(actionItemId);
    if (!actionItem) {
      throw new AppError('Action item not found.', 404);
    }

    actionItem.completed = completed;
    actionItem.completedAt = completed ? new Date() : null;
    await summary.save();

    return actionItem;
  },
};
