const { Router } = require('express');
const attemptController = require('../controllers/attempt.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = Router();

// All routes in this file require authentication
router.use(protect);

/**
 * @swagger
 * /attempts/{attemptId}/submit:
 *   post:
 *     summary: Submit answers for a quiz attempt
 *     tags: [Attempts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: attemptId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [answers]
 *             properties:
 *               answers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     questionId:
 *                       type: string
 *                     chosenOption:
 *                       type: string
 *     responses:
 *       200:
 *         description: Submission successful with score
 *       400:
 *         description: Time expired or already submitted
 */
router.post('/:attemptId/submit', attemptController.submitQuiz);

/**
 * @swagger
 * /attempts/{attemptId}/result:
 *   get:
 *     summary: Get result of a completed attempt
 *     tags: [Attempts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: attemptId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Result with score and details
 *       400:
 *         description: Quiz not yet submitted
 */
router.get('/:attemptId/result', attemptController.getResult);

module.exports = router;