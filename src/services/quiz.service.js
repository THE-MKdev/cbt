const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const AppError = require('../utils/AppError');

const getAllQuizzes = async (query = {}) => {
  const page = parseInt(query.page, 10) || 1;
  const limit = parseInt(query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  const [quizzes, total] = await Promise.all([
    prisma.quiz.findMany({
      select: {
        id: true,
        title: true,
        description: true,
        duration: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.quiz.count(),
  ]);

  return {
    data: quizzes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getQuizById = async (id) => {
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: { questions: true },
  });
  if (!quiz) {
    throw new AppError('Quiz not found', 404);
  }
  return quiz;
};

const createQuiz = async (data) => {
  const { questions, ...quizData } = data;
  return prisma.quiz.create({
    data: {
      ...quizData,
      questions: questions?.length
        ? { create: questions }
        : undefined,
    },
    include: { questions: true },
  });
};

const updateQuiz = async (id, data) => {
  const { questions, ...quizData } = data;

  const existingQuiz = await prisma.quiz.findUnique({ where: { id } });
  if (!existingQuiz) {
    throw new AppError('Quiz not found', 404);
  }

  const updatedQuiz = await prisma.quiz.update({
    where: { id },
    data: quizData,
    include: { questions: true },
  });

  if (questions) {
    await prisma.question.deleteMany({ where: { quizId: id } });
    await prisma.question.createMany({
      data: questions.map(q => ({ ...q, quizId: id })),
    });
    return prisma.quiz.findUnique({
      where: { id },
      include: { questions: true },
    });
  }

  return updatedQuiz;
};

const deleteQuiz = async (id) => {
  const quiz = await prisma.quiz.findUnique({ where: { id } });
  if (!quiz) {
    throw new AppError('Quiz not found', 404);
  }
  await prisma.quiz.delete({ where: { id } });
};

module.exports = { getAllQuizzes, getQuizById, createQuiz, updateQuiz, deleteQuiz };