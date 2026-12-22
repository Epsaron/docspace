import { asyncHandler } from '../utils/asyncHandler.js';
import { listEligibleRecipients, searchUsersByQuery } from '../services/auth.service.js';

export const listUsers = asyncHandler(async (req, res) => {
  const users = await listEligibleRecipients(req.user._id, {
    search: req.query.search,
  });
  res.status(200).json({
    success: true,
    data: { users },
  });
});

export const searchUsers = asyncHandler(async (req, res) => {
  const users = await searchUsersByQuery(req.query.q, req.user._id);
  res.status(200).json({
    success: true,
    data: { users },
  });
});
