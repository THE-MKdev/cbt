const { z } = require('zod');

const createQuizSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  duration: z.number().int().positive(),
  questions: z.array(z.object({
    text: z.string().min(1),
    type: z.enum(['multiple_choice', 'true_false']),
    options: z.array(z.string()).min(2),
    correctAnswer: z.string(),
  })).optional(),
});

const updateQuizSchema = createQuizSchema.partial();

module.exports = { createQuizSchema, updateQuizSchema };