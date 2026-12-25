import { summaryService } from './summary.service.js';
import { sendSuccess } from '../../utils/api-response.js';
import { asyncHandler } from '../../utils/async-handler.js';

export const summaryController = {
  generate: asyncHandler(async (req, res) => {
    const summary = await summaryService.generateSummary(
      req.params.groupId,
      req.user,
      req.body
    );
    return sendSuccess(res, 201, 'AI summary generated successfully', { summary });
  }),

  list: asyncHandler(async (req, res) => {
    const { summaries, meta } = await summaryService.listSummaries(req.params.groupId, req.query);
    return sendSuccess(res, 200, 'AI summaries retrieved successfully', { summaries }, meta);
  }),

  getById: asyncHandler(async (req, res) => {
    const summary = await summaryService.getSummaryById(
      req.params.groupId,
      req.params.summaryId
    );
    return sendSuccess(res, 200, 'AI summary retrieved successfully', { summary });
  }),

  updateActionItem: asyncHandler(async (req, res) => {
    const actionItem = await summaryService.updateActionItem(
      req.params.groupId,
      req.params.summaryId,
      req.params.actionItemId,
      req.body.completed
    );
    return sendSuccess(res, 200, 'Action item updated successfully', { actionItem });
  }),
};
