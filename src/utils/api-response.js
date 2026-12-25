/**
 * Sends a standardized success JSON response.
 * @param {import('express').Response} res
 * @param {number} statusCode
 * @param {string} message
 * @param {any} data
 * @param {object|null} meta
 */
export function sendSuccess(res, statusCode = 200, message = 'Success', data = null, meta = null) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  });
}

/**
 * Sends a standardized error JSON response.
 * @param {import('express').Response} res
 * @param {number} statusCode
 * @param {string} message
 * @param {Array|null} errors
 */
export function sendError(res, statusCode = 500, message = 'Internal server error', errors = null) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}
