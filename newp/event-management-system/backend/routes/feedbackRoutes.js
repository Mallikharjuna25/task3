import express from 'express';
import { submitFeedback, getEventAnalytics, editFeedback, deleteFeedback } from '../controllers/feedbackController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, authorize('student'), submitFeedback);
router.put('/:id', protect, authorize('student'), editFeedback);
router.delete('/:id', protect, authorize('student'), deleteFeedback);

router.get('/analytics/:eventId', protect, authorize('organizer'), getEventAnalytics);

export default router;
