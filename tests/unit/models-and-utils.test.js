import { describe, it, expect } from 'vitest';
import { buildPairKey } from '../../src/models/friendship.model.js';
import { buildPaginationMeta, parsePagination } from '../../src/utils/pagination.js';
import { AppError } from '../../src/utils/app-error.js';

describe('Core Utilities', () => {
  it('buildPairKey produces identical key regardless of user ID order', () => {
    const a = '507f1f77bcf86cd799439011';
    const b = '507f1f77bcf86cd799439022';
    expect(buildPairKey(a, b)).toBe(buildPairKey(b, a));
  });

  it('parsePagination and buildPaginationMeta calculate limits and pages accurately', () => {
    const { page, limit, skip } = parsePagination({ page: '2', limit: '15' });
    expect(page).toBe(2);
    expect(limit).toBe(15);
    expect(skip).toBe(15);

    const meta = buildPaginationMeta(35, page, limit);
    expect(meta.totalPages).toBe(3);
    expect(meta.hasNextPage).toBe(true);
    expect(meta.hasPrevPage).toBe(true);
  });

  it('AppError sets statusCode and isOperational', () => {
    const err = new AppError('Forbidden', 403);
    expect(err.statusCode).toBe(403);
    expect(err.isOperational).toBe(true);
  });
});
