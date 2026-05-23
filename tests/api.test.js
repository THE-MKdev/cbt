const request = require('supertest');
const app = require('../src/app');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

let studentToken, adminToken, quizId, attemptId, question1Id, question2Id;

const studentEmail = `student_${Date.now()}@test.com`;
const adminEmail = `admin_${Date.now()}@test.com`;
const password = 'test1234';

beforeAll(async () => {
  // Clean up any leftover test users from previous runs
  await prisma.user.deleteMany({
    where: {
      email: { in: [studentEmail, adminEmail] },
    },
  });
});

afterAll(async () => {
  // Delete test data
  await prisma.user.deleteMany({
    where: {
      email: { in: [studentEmail, adminEmail] },
    },
  });
  await prisma.$disconnect();
});

describe('CBT API Full Flow', () => {
  // ---------- AUTH ----------
  it('should register a new student', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: studentEmail, password, name: 'Test Student' });
    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe('success');
    expect(res.body.data.token).toBeDefined();
    studentToken = res.body.data.token;
  });

  it('should register a new admin', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: adminEmail, password, role: 'ADMIN', name: 'Test Admin' });
    expect(res.statusCode).toBe(201);
    adminToken = res.body.data.token;
  });

  it('should login as admin', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: adminEmail, password });
    expect(res.statusCode).toBe(200);
    adminToken = res.body.data.token; // update token
  });

  it('should reject duplicate registration', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: studentEmail, password });
    expect(res.statusCode).toBe(400);
  });

  // ---------- QUIZ CRUD (admin only) ----------
  it('should allow admin to create a quiz', async () => {
    const res = await request(app)
      .post('/quizzes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Quiz',
        duration: 10,
        questions: [
          {
            text: 'What is 1+1?',
            type: 'multiple_choice',
            options: ['1', '2', '3', '4'],
            correctAnswer: '1',
          },
          {
            text: 'Earth is flat',
            type: 'true_false',
            options: ['True', 'False'],
            correctAnswer: '1',
          },
        ],
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.id).toBeDefined();
    quizId = res.body.data.id;
    // Store question IDs for submission
    question1Id = res.body.data.questions[0].id;
    question2Id = res.body.data.questions[1].id;
  });

  it('should not allow student to create a quiz', async () => {
    const res = await request(app)
      .post('/quizzes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Hack', duration: 5 });
    expect(res.statusCode).toBe(403);
  });

  it('should return all quizzes', async () => {
    const res = await request(app).get('/quizzes');
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('should return a single quiz by ID', async () => {
    const res = await request(app).get(`/quizzes/${quizId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.questions).toHaveLength(2);
  });

  // ---------- STUDENT QUIZ TAKING ----------
  it('should start a quiz for student', async () => {
    const res = await request(app)
      .post(`/quizzes/${quizId}/start`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.statusCode).toBe(201);
    expect(res.body.data.attemptId).toBeDefined();
    attemptId = res.body.data.attemptId;
    expect(res.body.data.questions).toHaveLength(2);
    // Ensure correct answers are not exposed
    expect(res.body.data.questions[0].correctAnswer).toBeUndefined();
  });

  it('should submit answers and get a score', async () => {
    const res = await request(app)
      .post(`/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: [
          { questionId: question1Id, chosenOption: '1' }, // correct
          { questionId: question2Id, chosenOption: '1' }, // correct
        ],
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.score).toBe(100);
    expect(res.body.data.completed).toBe(true);
  });

  it('should return result after submission', async () => {
    const res = await request(app)
      .get(`/attempts/${attemptId}/result`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.details).toHaveLength(2);
    expect(res.body.data.details[0].isCorrect).toBe(true);
  });

  it('should prevent starting the same quiz again', async () => {
    const res = await request(app)
      .post(`/quizzes/${quizId}/start`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/already taken/);
  });

  // ---------- ADMIN UPDATE/DELETE ----------
  it('should allow admin to update quiz', async () => {
    const res = await request(app)
      .put(`/quizzes/${quizId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Updated Quiz' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.title).toBe('Updated Quiz');
  });

  it('should allow admin to delete quiz', async () => {
    const res = await request(app)
      .delete(`/quizzes/${quizId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(204);
  });
});