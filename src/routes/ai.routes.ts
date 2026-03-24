import { Router } from 'express';
import { protectMiddleware } from '../middleware/auth.middleware';
import { generateComment, rewriteComment } from '../controllers/ai.controller';

const router = Router();

// Generate a comment based on post content
router.post('/generate-comment', protectMiddleware, generateComment);

// Rewrite a draft comment to be polite/correct
router.post('/rewrite-comment', protectMiddleware, rewriteComment);

export default router;
