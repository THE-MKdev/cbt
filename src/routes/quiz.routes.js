const { Router } = require('express');
const quizController = require('../controllers/quiz.controller');
const attemptController = require('../controllers/attempt.controller');   // <-- add this
const { protect, restrictTo } = require('../middlewares/auth.middleware');

const router = Router();

// ------- Public routes -------
router.get('/', quizController.getQuizzes);
router.get('/:id', quizController.getQuiz);

// ------- Student-only route -------
router.post('/:quizId/start', protect, attemptController.startQuiz);   // <-- add here

// ------- Admin-only routes (protected + restricted) -------
router.use(protect);
router.use(restrictTo('ADMIN'));

router.post('/', quizController.createQuiz);
router.put('/:id', quizController.updateQuiz);
router.delete('/:id', quizController.deleteQuiz);

module.exports = router;