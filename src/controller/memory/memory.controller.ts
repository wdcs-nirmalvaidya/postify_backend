import { Request, Response } from 'express';
import { generateMemoriesForUser } from '../../services/memory.service';
import { entryLogger, errorLogger } from '../../utils/logger';

interface AuthRequest extends Request {
    user?: { id: string; role: string; username: string };
}

export const getMemories = async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    const username = req.user?.username; // We need to ensure username is in the req.user token payload

    entryLogger(`User ${userId} fetching memories.`);

    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    try {
        // If username isn't in token payload for some reason, we'd need to fetch User model.
        // Let's check user model just to be safe.
        import("../../models/index").then(async ({ User }) => {
            const userParams = await User.findByPk(userId);
            if (!userParams) {
                return res.status(404).json({ message: "User not found" });
            }
            const memories = await generateMemoriesForUser(userId, userParams.username, userId);

            res.setHeader('Cache-Control', 'no-store');
            return res.status(200).json({
                message: "Memories retrieved successfully",
                memories
            });
        });

    } catch (error: any) {
        errorLogger(error, `Failed to fetch memories for user ${userId}`);
        return res.status(500).json({ message: "Server error during memories retrieval." });
    }
};
