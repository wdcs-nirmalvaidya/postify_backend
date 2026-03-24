import authRouter from './auth.routes';
import postRouter from './post.routes';
import commentRouter from './comment.routes';
import { Router } from 'express';
import userRouter from './user.routes';
import notificationRouter from './notification.routes';


import chatRouter from './chat.routes';
import storyRouter from './story.routes';
import aiRouter from './ai.routes';
import memoryRouter from './memory.routes';

const indexRouter = Router();

indexRouter.use('/auth', authRouter);
indexRouter.use('/posts', postRouter);
indexRouter.use('/comments', commentRouter);
indexRouter.use('/users', userRouter);
indexRouter.use('/notifications', notificationRouter);
indexRouter.use('/chat', chatRouter);
indexRouter.use('/stories', storyRouter);
indexRouter.use('/ai', aiRouter);
indexRouter.use('/memories', memoryRouter);

export default indexRouter;
