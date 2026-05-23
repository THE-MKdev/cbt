const userService = require('../services/user.service');
const { z } = require('zod');
const AppError = require('../utils/AppError');

// --- Validation Schemas ---
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional(),
  role: z.enum(['ADMIN', 'STUDENT']).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// --- Helper to catch async errors ---
const catchAsync = (fn) => (req, res, next) => {
  fn(req, res, next).catch(next);
};

exports.register = catchAsync(async (req, res) => {
  const validated = registerSchema.parse(req.body);
  const result = await userService.register(validated);
  res.status(201).json({ status: 'success', data: result });
});

exports.login = catchAsync(async (req, res) => {
  const validated = loginSchema.parse(req.body);
  const result = await userService.login(validated);
  res.status(200).json({ status: 'success', data: result });
});