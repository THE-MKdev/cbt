const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const AppError = require('../utils/AppError');

const startAttempt = async (userId, quizId) => {
  // 1. Check if quiz exists and get its details + questions
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { questions: true },
  });
  if (!quiz) {
    throw new AppError('Quiz not found', 404);
  }

  // 2. Check if user already has an attempt (any, even completed? We only want one ever)
  const existingAttempt = await prisma.attempt.findUnique({
    where: {
      userId_quizId: { userId, quizId },
    },
  });
  if (existingAttempt) {
    throw new AppError('You have already taken this quiz', 400);
  }

  // 3. Create the attempt
  const attempt = await prisma.attempt.create({
    data: {
      userId,
      quizId,
      startTime: new Date(),
    },
  });

  // 4. Return quiz questions without correct answers
  const sanitizedQuestions = quiz.questions.map(q => ({
    id: q.id,
    text: q.text,
    type: q.type,
    options: q.options,
  }));

  return {
    attemptId: attempt.id,
    startTime: attempt.startTime,
    duration: quiz.duration, // minutes
    questions: sanitizedQuestions,
  };
};

const submitAttempt = async (attemptId, userId, answers) => {
  // 1. Fetch the attempt
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      quiz: { include: { questions: true } },
      answers: true,
    },
  });

  if (!attempt) {
    throw new AppError('Attempt not found', 404);
  }
  if (attempt.userId !== userId) {
    throw new AppError('This attempt does not belong to you', 403);
  }
  if (attempt.completed) {
    throw new AppError('This quiz has already been submitted', 400);
  }

  // 2. Enforce time limit
  const quiz = attempt.quiz;
  const endTime = new Date(attempt.startTime.getTime() + quiz.duration * 60000);
  if (new Date() > endTime) {
    // Mark as timed out and disallow submission
    await prisma.attempt.update({
      where: { id: attemptId },
      data: { completed: true, endTime: new Date(), score: 0 },
    });
    throw new AppError('Time has expired', 400);
  }

  // 3. Validate answers array
  if (!Array.isArray(answers)) {
    throw new AppError('Answers must be an array', 400);
  }

  // 4. Save each answer
  for (const ans of answers) {
    const question = quiz.questions.find(q => q.id === ans.questionId);
    if (!question) {
      throw new AppError(`Question ${ans.questionId} not found in this quiz`, 400);
    }
    await prisma.answer.create({
      data: {
        attemptId: attempt.id,
        questionId: ans.questionId,
        chosenOption: ans.chosenOption,
      },
    });
  }

  // 5. Calculate score
  const totalQuestions = quiz.questions.length;
  let correctCount = 0;
  const savedAnswers = await prisma.answer.findMany({
    where: { attemptId: attempt.id },
  });

  for (const saved of savedAnswers) {
    const q = quiz.questions.find(q => q.id === saved.questionId);
    if (q && saved.chosenOption === q.correctAnswer) {
      correctCount++;
    }
  }
  const score = (correctCount / totalQuestions) * 100;

  // 6. Update attempt as completed with score and endTime
  const updatedAttempt = await prisma.attempt.update({
    where: { id: attemptId },
    data: {
      completed: true,
      endTime: new Date(),
      score,
    },
  });

  return {
    attemptId: updatedAttempt.id,
    score: updatedAttempt.score,
    totalQuestions,
    correctCount,
    completed: true,
  };
};

const getResult = async (attemptId, userId) => {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      quiz: { include: { questions: true } },
      answers: true,
    },
  });

  if (!attempt) throw new AppError('Attempt not found', 404);
  if (attempt.userId !== userId) throw new AppError('Not your attempt', 403);
  if (!attempt.completed) throw new AppError('Quiz not yet submitted', 400);

  // Build detailed result
  const details = attempt.quiz.questions.map(q => {
    const userAnswer = attempt.answers.find(a => a.questionId === q.id);
    return {
      question: q.text,
      yourAnswer: userAnswer ? userAnswer.chosenOption : null,
      correctAnswer: q.correctAnswer,
      isCorrect: userAnswer && userAnswer.chosenOption === q.correctAnswer,
    };
  });

  return {
    attemptId: attempt.id,
    score: attempt.score,
    totalQuestions: attempt.quiz.questions.length,
    correctCount: details.filter(d => d.isCorrect).length,
    completed: attempt.completed,
    details,
  };
};

module.exports = { startAttempt, submitAttempt, getResult };