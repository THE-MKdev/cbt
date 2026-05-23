const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  // 1. Create admin user (password = "admin123")
  const hashedPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@quiz.com' },
    update: {},
    create: {
      email: 'admin@quiz.com',
      password: hashedPassword,
      role: Role.ADMIN,
      name: 'Admin User',
    },
  });
  console.log('Seeded admin:', admin.email);

  // 2. Create a sample quiz (only if not already seeded)
  const existingQuiz = await prisma.quiz.findFirst({
    where: { title: 'JavaScript Basics' },
  });
  if (!existingQuiz) {
    await prisma.quiz.create({
      data: {
        title: 'JavaScript Basics',
        description: 'Test your JS fundamentals',
        duration: 15,
        questions: {
          create: [
            {
              text: 'What is the output of typeof null?',
              type: 'multiple_choice',
              options: ['null', 'undefined', 'object', 'boolean'],
              correctAnswer: '2',
            },
            {
              text: 'Is JavaScript a compiled language?',
              type: 'true_false',
              options: ['True', 'False'],
              correctAnswer: '1',
            },
          ],
        },
      },
    });
    console.log('Seeded sample quiz.');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());