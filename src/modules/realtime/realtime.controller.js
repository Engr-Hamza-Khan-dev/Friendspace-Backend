import { realtimeService } from './realtime.service.js';
import { sendSuccess } from '../../utils/api-response.js';
import { asyncHandler } from '../../utils/async-handler.js';

export const realtimeController = {
  auth: asyncHandler(async (req, res) => {
    const tokenRequest = await realtimeService.createAuthTokenRequest(req.user._id);
    return sendSuccess(res, 200, 'Ably token request generated', { tokenRequest });
  }),
};
