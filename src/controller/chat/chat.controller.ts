import { Request, Response } from 'express';
import { Conversation, Message } from '../../models/chat.model';
import { User } from '../../models/index';
import { Op } from 'sequelize';

// Extended Request interface to include user from auth middleware
interface AuthRequest extends Request {
    user?: any;
}

// Helper function to populate participants
const populateParticipants = async (conversation: any) => {
    const participantIds = conversation.participants;
    const users = await User.findAll({
        where: {
            id: {
                [Op.in]: participantIds
            }
        },
        attributes: ['id', 'username', 'name', 'avatar_url']
    });

    // Maintain order if possible, or just map
    // Returning users as is since order in participants array might not match exactly 
    // but usually we want to map them back to the original array structure if order matters.
    // For now, returning the users found.
    return users.map(u => u.toJSON());
};

export const getConversations = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        // Find conversations where the user is a participant
        const conversations = await Conversation.find({
            participants: userId
        }).sort({ updatedAt: -1 });

        // Populate participant details from Postgres (User model)
        const populatedConversations = await Promise.all(conversations.map(async (conv) => {
            const participantIds = conv.participants;
            const users = await User.findAll({
                where: {
                    id: {
                        [Op.in]: participantIds
                    }
                },
                attributes: ['id', 'username', 'name', 'avatar_url']
            });

            // Map users to json
            const participants = users.map(u => u.toJSON());

            // Fetch last message details if exists
            let lastMessageObj = null;
            if (conv.lastMessageId) {
                const msg = await Message.findById(conv.lastMessageId);
                if (msg) {
                    lastMessageObj = {
                        ...msg.toJSON(),
                        id: msg._id,
                        contentText: msg.content // Map content to contentText
                    };
                }
            }

            return {
                id: conv._id,
                participants: participants,
                lastMessage: lastMessageObj, // Return object instead of string
                updatedAt: conv.updatedAt,
                unreadCount: 0 // Placeholder, implement real count if needed
            };
        }));

        res.status(200).json(populatedConversations);
    } catch (error) {
        console.error('Error fetching conversations:', error);
        res.status(500).json({ message: 'Failed to fetch conversations' });
    }
};

export const createConversation = async (req: AuthRequest, res: Response) => {
    try {
        const senderId = req.user.id;
        const { receiverId } = req.body;

        if (!receiverId) {
            return res.status(400).json({ message: 'Receiver ID is required' });
        }

        // Check if conversation already exists
        let conversation = await Conversation.findOne({
            participants: { $all: [senderId, receiverId] }
        });

        if (!conversation) {
            conversation = await Conversation.create({
                participants: [senderId, receiverId],
                updatedAt: new Date()
            });
        }

        // Fetch participants details
        const users = await User.findAll({
            where: {
                id: {
                    [Op.in]: [senderId, receiverId]
                }
            },
            attributes: ['id', 'username', 'name', 'avatar_url']
        });
        const participants = users.map(u => u.toJSON());

        res.status(201).json({
            ...conversation.toJSON(),
            id: conversation._id,
            conversationId: conversation._id,
            participants: participants,
            lastMessage: null, // Ensure explicit null for new conversation
            unreadCount: 0
        });
    } catch (error) {
        console.error('Error creating conversation:', error);
        res.status(500).json({ message: 'Failed to create conversation' });
    }
};

export const getMessages = async (req: AuthRequest, res: Response) => {
    try {
        const { conversationId } = req.params;
        const { page = 1, limit = 20 } = req.query;

        const messages = await Message.find({ conversationId })
            .sort({ createdAt: -1 })
            .skip((Number(page) - 1) * Number(limit))
            .limit(Number(limit));

        // Get unique sender IDs
        const senderIds = [...new Set(messages.map(msg => msg.senderId))];

        // Fetch user details from Postgres
        const senders = await User.findAll({
            where: {
                id: {
                    [Op.in]: senderIds
                }
            },
            attributes: ['id', 'username', 'name', 'avatar_url']
        });

        // Create a map for quick lookup
        const senderMap = senders.reduce((acc, sender) => {
            acc[sender.id] = sender;
            return acc;
        }, {} as Record<string, any>);

        // Attach sender details to messages
        const populatedMessages = messages.map(msg => {
            const msgObj = msg.toJSON();
            return {
                ...msgObj,
                id: msgObj._id, // Ensure id field is present
                contentText: msg.content, // Map content to contentText for frontend
                sender: senderMap[msg.senderId] ? senderMap[msg.senderId].toJSON() : null
            };
        });

        res.status(200).json(populatedMessages.reverse()); // Return in chronological order usually
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ message: 'Failed to fetch messages' });
    }
};

export const sendMessage = async (req: AuthRequest, res: Response) => {
    console.log('sendMessage called with params:', req.params, 'body:', req.body, 'user:', req.user);
    try {
        const { conversationId } = req.params;
        const { content } = req.body;
        const senderId = req.user.id;

        const newMessage = await Message.create({
            conversationId,
            senderId,
            content
        });

        // Update conversation with last message
        await Conversation.findByIdAndUpdate(conversationId, {
            lastMessage: content,
            lastMessageId: newMessage._id,
            updatedAt: new Date()
        });

        // Populate sender details for the response and socket event
        // In a real app we might want to optimize this by just sending the senderId and letting client resolve
        // or by caching user details. Here we follow the pattern of getMessages
        const sender = await User.findOne({
            where: { id: senderId },
            attributes: ['id', 'username', 'name', 'avatar_url']
        });

        const messageData = {
            ...newMessage.toJSON(),
            id: newMessage._id,
            contentText: content, // Map content to contentText for frontend
            sender: sender ? sender.toJSON() : null
        };

        // Emit socket event
        const io = req.app.get('io');
        if (io) {
            // Get conversation participants to emit to them
            const conversation = await Conversation.findById(conversationId);
            if (conversation) {
                conversation.participants.forEach(participantId => {
                    if (participantId !== senderId) {
                        io.to(participantId).emit('receiveMessage', messageData);
                    }
                });
            }
        }

        res.status(201).json(messageData);

    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ message: 'Failed to send message' });
    }
};

export const markConversationAsRead = async (req: AuthRequest, res: Response) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user.id; // User marking as read

        // Find messages in this conversation not read by this user
        // This is a simplified version. In a real app, you'd update specific messages.
        // Or just update the 'readBy' array for all unread messages.

        await Message.updateMany(
            { conversationId, readBy: { $ne: userId } },
            { $addToSet: { readBy: userId } }
        );

        res.status(200).json({ message: 'Conversation marked as read' });
    } catch (error) {
        console.error('Error marking conversation as read:', error);
        res.status(500).json({ message: 'Failed to mark as read' });
    }
}
