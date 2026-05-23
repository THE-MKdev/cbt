const attemptService = require('../services/attempt.service');
const { z } = require('zod');
const AppError = require('../utils/AppError');

const catchAsync = (fn) => (req, res, next) => fn(req, res, next).catch(next);

const submitAnswerSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      chosenOption: z.string(),
    })
  ),
});

exports.startQuiz = catchAsync(async (req, res) => {
  const { quizId } = req.params;
  const userId = req.user.id; // from auth middleware
  const data = await attemptService.startAttempt(userId, quizId);
  res.status(201).json({ status: 'success', data });
});

exports.submitQuiz = catchAsync(async (req, res) => {
  const { attemptId } = req.params;
  const { answers } = submitAnswerSchema.parse(req.body);
  const result = await attemptService.submitAttempt(attemptId, req.user.id, answers);
  res.status(200).json({ status: 'success', data: result });
});

exports.getResult = catchAsync(async (req, res) => {
  const { attemptId } = req.params;
  const result = await attemptService.getResult(attemptId, req.user.id);
  res.status(200).json({ status: 'success', data: result });
});