import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Story, StoryView, User } from '../models';
import { Op } from 'sequelize';

export const createStory = async (req: AuthenticatedRequest, res: Response) => {
    try {
        let media_url = req.body.media_url;

        if (req.file) {
            media_url = `http://localhost:4000/uploads/${req.file.filename}`;
        }

        const user_id = req.user?.id;

        if (!media_url) {
            return res.status(400).json({ success: false, message: 'media_url or file is required' });
        }

        // Set expiration securely to 24 hours from now
        const expires_at = new Date();
        expires_at.setHours(expires_at.getHours() + 24);

        const story = await Story.create({
            user_id,
            media_url,
            expires_at,
        });

        res.status(201).json({ success: true, data: story });
    } catch (error) {
        console.error('Error in createStory:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

export const getFeedStories = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const user_id = req.user?.id;

        // Fetch active stories (expires_at > now)
        const activeStories = await Story.findAll({
            where: {
                expires_at: {
                    [Op.gt]: new Date(),
                },
            },
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'username', 'name', 'avatar_url'],
                },
                {
                    model: StoryView,
                    as: 'views',
                    where: { user_id },
                    required: false, // LEFT JOIN
                },
            ],
            order: [['created_at', 'ASC']],
        });

        // Group stories by User
        const groupedStoriesMap = new Map();

        activeStories.forEach((story: any) => {
            const uId = story.user.id;
            if (!groupedStoriesMap.has(uId)) {
                groupedStoriesMap.set(uId, {
                    user: story.user,
                    stories: [],
                    allViewed: true,
                });
            }

            const isViewed = story.views && story.views.length > 0;
            const group = groupedStoriesMap.get(uId);

            group.stories.push({
                ...story.toJSON(),
                isViewed,
            });

            if (!isViewed) {
                group.allViewed = false;
            }
        });

        // Move users with unviewed stories to the front, followed by viewed
        const sortedGroups = Array.from(groupedStoriesMap.values()).sort((a, b) => {
            if (a.user.id === user_id) return -1; // Current user's stories always first
            if (b.user.id === user_id) return 1;
            if (a.allViewed === b.allViewed) return 0;
            return a.allViewed ? 1 : -1;
        });

        res.status(200).json({ success: true, data: sortedGroups });
    } catch (error) {
        console.error('Error in getFeedStories:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

export const markStoryViewed = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const { story_id } = req.params;
        const user_id = req.user?.id;

        if (!user_id) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        await StoryView.findOrCreate({
            where: { story_id, user_id },
            defaults: { story_id, user_id }
        });

        res.status(200).json({ success: true, message: 'Story marked as viewed' });
    } catch (error) {
        console.error('Error in markStoryViewed:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

export const deleteStory = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const { id } = req.params;
        const user_id = req.user?.id;

        const story = await Story.findOne({ where: { id, user_id } });
        if (!story) {
            return res.status(404).json({ success: false, message: 'Story not found or unauthorized' });
        }

        await story.destroy();
        res.status(200).json({ success: true, message: 'Story deleted successfully' });
    } catch (error) {
        console.error('Error in deleteStory:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
