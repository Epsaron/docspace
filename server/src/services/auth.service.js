import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { getEnv } from '../config/env.js';

function signToken(userId) {
  const env = getEnv();
  return jwt.sign({ sub: userId.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export async function registerUser({ name, email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
  });

  const token = signToken(user._id);
  return {
    user: user.toSafeObject(),
    token,
  };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const token = signToken(user._id);
  return {
    user: user.toSafeObject(),
    token,
  };
}

export async function updateUserProfile(userId, { name }) {
  const user = await User.findByIdAndUpdate(
    userId,
    { name: name.trim() },
    { new: true, runValidators: true }
  ).select('name email createdAt updatedAt');

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  return user.toSafeObject();
}

function toRecipientObject(user) {
  const email = user.email || '';
  return {
    _id: user._id,
    name: user.name,
    email,
    username: user.username || email.split('@')[0] || '',
  };
}

export async function listEligibleRecipients(excludeUserId, { search } = {}) {
  const filter = {
    _id: { $ne: excludeUserId },
  };

  const trimmed = String(search || '').trim();
  if (trimmed) {
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ email: regex }, { name: regex }];
  }

  const users = await User.find(filter)
    .select('name email')
    .sort({ name: 1, email: 1 })
    .limit(200)
    .lean();

  return users.map(toRecipientObject);
}

export async function searchUsersByQuery(query, excludeUserId) {
  const trimmed = String(query || '').trim();
  if (!trimmed || trimmed.length < 2) {
    return [];
  }

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, 'i');

  const users = await User.find({
    _id: { $ne: excludeUserId },
    $or: [{ email: regex }, { name: regex }],
  })
    .select('name email')
    .limit(20)
    .lean();

  return users.map(toRecipientObject);
}
