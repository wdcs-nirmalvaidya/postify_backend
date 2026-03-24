import { Router } from 'express';
import { protectMiddleware } from '../middleware/auth.middleware';
import {
    createStory,
    getFeedStories,
    markStoryViewed,
    deleteStory
} from '../controllers/story.controller';
import { upload } from '../middleware/upload.middleware';

const router = Router();

// Retrieve all active stories grouped by user for the feed display
router.get('/feed', protectMiddleware, getFeedStories);

// Create a new story
router.post('/', protectMiddleware, upload.single('media'), createStory);

// Mark a specific story as viewed by the authenticated user
router.post('/:story_id/view', protectMiddleware, markStoryViewed);

// Delete a story early
router.delete('/:id', protectMiddleware, deleteStory);

export default router;
