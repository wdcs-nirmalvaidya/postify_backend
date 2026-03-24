import { Router } from 'express';
import { getMemories } from '../controller/memory/memory.controller';
import { protectMiddleware } from '../middleware/auth.middleware';

const memoryRouter = Router();

memoryRouter.get('/', protectMiddleware as any, getMemories as any);

export default memoryRouter;
