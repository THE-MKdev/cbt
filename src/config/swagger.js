const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'CBT Quiz API',
      version: '1.0.0',
      description: 'REST API for a Computer-Based Test system',
    },
    servers: [{ url: 'http://localhost:3000', description: 'Development server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        QuizInput: {
          type: 'object',
          required: ['title', 'duration'],
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            duration: { type: 'integer', example: 15 },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  text: { type: 'string' },
                  type: { type: 'string', enum: ['multiple_choice', 'true_false'] },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
    tags: [
      { name: 'Health', description: 'Server health check' },
      { name: 'Quizzes', description: 'Quiz management' },
      { name: 'Auth', description: 'Authentication' },
    ],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);
module.exports = swaggerSpec;