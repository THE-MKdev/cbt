const quizService = require('../services/quiz.service');
const { createQuizSchema, updateQuizSchema } = require('../validators/quiz.validator');
const AppError = require('../utils/AppError');

const catchAsync = (fn) => (req, res, next) => {
  fn(req, res, next).catch(next);
};

exports.getQuizzes = catchAsync(async (req, res) => {
  const result = await quizService.getAllQuizzes(req.query);
  res.status(200).json({ status: 'success', ...result });
});

exports.getQuiz = catchAsync(async (req, res) => {
  const quiz = await quizService.getQuizById(req.params.id);
  res.status(200).json({ status: 'success', data: quiz });
});

exports.createQuiz = catchAsync(async (req, res) => {
  const validated = createQuizSchema.parse(req.body);
  const quiz = await quizService.createQuiz(validated);
  res.status(201).json({ status: 'success', data: quiz });
});

exports.updateQuiz = catchAsync(async (req, res) => {
  const validated = updateQuizSchema.parse(req.body);
  const quiz = await quizService.updateQuiz(req.params.id, validated);
  res.status(200).json({ status: 'success', data: quiz });
});

exports.deleteQuiz = catchAsync(async (req, res) => {
  await quizService.deleteQuiz(req.params.id);
  res.status(204).send();
});