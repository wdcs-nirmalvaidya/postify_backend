import { Router } from "express";
import {
    getConversations,
    createConversation,
    getMessages,
    sendMessage,
    markConversationAsRead
} from "../controller/chat/chat.controller";
import { protectMiddleware } from "../middleware/auth.middleware";

const chatRouter = Router();

// Apply auth middleware to all chat routes
chatRouter.use(protectMiddleware);

chatRouter.get("/conversations", getConversations);
chatRouter.post("/conversations", createConversation);
chatRouter.get("/conversations/:conversationId/messages", getMessages);
chatRouter.post("/conversations/:conversationId/messages", sendMessage);
chatRouter.post("/conversations/:conversationId/read", markConversationAsRead);

export default chatRouter;
