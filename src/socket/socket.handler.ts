import { Server, Socket } from 'socket.io';
import { Conversation, Message } from '../models/chat.model';
import { User } from '../models/index';

// Track online users: userId -> Set of socketIds
const onlineUsers = new Map<string, Set<string>>();

export const socketHandler = (io: Server) => {
    io.on('connection', (socket: Socket) => {
        console.log('🔌 A user connected:', socket.id);

        // --- JOIN USER ROOM & MARK ONLINE ---
        socket.on('join_user', (userId: string) => {
            if (!userId) return;
            socket.join(userId);
            socket.data.userId = userId;
            if (!onlineUsers.has(userId)) {
                onlineUsers.set(userId, new Set());
            }
            onlineUsers.get(userId)!.add(socket.id);
            // Broadcast online status to everyone
            io.emit('user_online', userId);
            // Send full online users list to newly connected user
            socket.emit('online_users', Array.from(onlineUsers.keys()));
            console.log(`User ${userId} online (${onlineUsers.get(userId)!.size} connections)`);
        });

        // --- SEND MESSAGE ---
        socket.on('send_message', async (payload) => {
            try {
                const { conversationId, senderId, content, tempId, mediaUrl, mediaType } = payload;
                console.log('📩 Received send_message:', payload);

                // 1. Save to MongoDB
                const newMessage = await Message.create({
                    conversationId,
                    senderId,
                    content: content || null,
                    mediaUrl: mediaUrl || null,
                    mediaType: mediaType || null,
                    readBy: [],
                    reactions: [],
                    deletedFor: [],
                    deletedForEveryone: false,
                });

                // 2. Update Conversation
                await Conversation.findByIdAndUpdate(conversationId, {
                    lastMessage: content || (mediaType === 'image' ? '📷 Image' : '🎤 Voice message'),
                    lastMessageId: newMessage._id,
                    updatedAt: new Date()
                });

                // 3. Fetch Sender Details (SQL DB)
                const sender = await User.findOne({
                    where: { id: senderId },
                    attributes: ['id', 'username', 'name', 'avatar_url']
                });

                // 4. Construct Message Data
                const messageData = {
                    ...newMessage.toJSON(),
                    id: newMessage._id,
                    contentText: content || null,
                    mediaUrl: newMessage.mediaUrl,
                    mediaType: newMessage.mediaType,
                    sender: sender ? sender.toJSON() : null,
                    tempId,
                    readBy: [],
                    reactions: [],
                    deletedForEveryone: false,
                };

                // 5. Emit to Recipients
                const conversation = await Conversation.findById(conversationId);
                if (conversation) {
                    conversation.participants.forEach(participantId => {
                        io.to(participantId).emit('receive_message', messageData);
                        if (participantId !== senderId) {
                            io.to(participantId).emit('unread_notification', {
                                conversationId,
                                lastMessage: messageData,
                                sender: messageData.sender
                            });
                        }
                    });
                }

            } catch (error) {
                console.error('❌ Error handling send_message:', error);
                socket.emit('error_sending_message', { error: 'Failed to send message' });
            }
        });

        // --- TYPING INDICATOR ---
        socket.on('typing_start', async ({ conversationId, userId, username }) => {
            try {
                const conversation = await Conversation.findById(conversationId);
                if (conversation) {
                    conversation.participants.forEach(participantId => {
                        if (participantId !== userId) {
                            io.to(participantId).emit('user_typing', { conversationId, userId, username, isTyping: true });
                        }
                    });
                }
            } catch (error) {
                console.error('Error handling typing_start:', error);
            }
        });

        socket.on('typing_stop', async ({ conversationId, userId }) => {
            try {
                const conversation = await Conversation.findById(conversationId);
                if (conversation) {
                    conversation.participants.forEach(participantId => {
                        if (participantId !== userId) {
                            io.to(participantId).emit('user_typing', { conversationId, userId, isTyping: false });
                        }
                    });
                }
            } catch (error) {
                console.error('Error handling typing_stop:', error);
            }
        });

        // --- READ RECEIPTS ---
        socket.on('mark_read', async ({ conversationId, userId }) => {
            try {
                // Mark all unread messages in conversation as read by this user
                const messages = await Message.find({
                    conversationId,
                    senderId: { $ne: userId },
                    'readBy.userId': { $ne: userId }
                });

                const messageIds = messages.map(m => m._id);

                if (messageIds.length > 0) {
                    await Message.updateMany(
                        { _id: { $in: messageIds } },
                        { $push: { readBy: { userId, readAt: new Date() } } }
                    );

                    // Notify sender of each message that it was read
                    const conversation = await Conversation.findById(conversationId);
                    if (conversation) {
                        conversation.participants.forEach(participantId => {
                            if (participantId !== userId) {
                                io.to(participantId).emit('messages_read', { conversationId, readBy: userId, messageIds });
                            }
                        });
                    }
                }
            } catch (error) {
                console.error('Error handling mark_read:', error);
            }
        });

        // --- MESSAGE REACTIONS ---
        socket.on('message_reaction', async ({ messageId, userId, emoji, conversationId }) => {
            try {
                const message = await Message.findById(messageId);
                if (!message) return;

                const existingIndex = message.reactions.findIndex(r => r.userId === userId);

                if (existingIndex !== -1) {
                    if (message.reactions[existingIndex].emoji === emoji) {
                        // Remove reaction (toggle off)
                        message.reactions.splice(existingIndex, 1);
                    } else {
                        // Change reaction
                        message.reactions[existingIndex].emoji = emoji;
                    }
                } else {
                    message.reactions.push({ userId, emoji });
                }

                await message.save();

                // Notify all participants
                const conversation = await Conversation.findById(conversationId);
                if (conversation) {
                    conversation.participants.forEach(participantId => {
                        io.to(participantId).emit('reaction_updated', {
                            messageId,
                            reactions: message.reactions,
                            conversationId
                        });
                    });
                }
            } catch (error) {
                console.error('Error handling message_reaction:', error);
            }
        });

        // --- DELETE MESSAGE ---
        socket.on('delete_message', async ({ messageId, userId, forEveryone, conversationId }) => {
            try {
                const message = await Message.findById(messageId);
                if (!message) return;

                if (forEveryone && message.senderId === userId) {
                    message.deletedForEveryone = true;
                    message.content = '';
                    await message.save();

                    // Notify all participants
                    const conversation = await Conversation.findById(conversationId);
                    if (conversation) {
                        conversation.participants.forEach(participantId => {
                            io.to(participantId).emit('message_deleted', {
                                messageId,
                                conversationId,
                                forEveryone: true
                            });
                        });
                    }
                } else {
                    // Delete for self only
                    if (!message.deletedFor.includes(userId)) {
                        message.deletedFor.push(userId);
                        await message.save();
                    }
                    socket.emit('message_deleted', {
                        messageId,
                        conversationId,
                        forEveryone: false
                    });
                }
            } catch (error) {
                console.error('Error handling delete_message:', error);
            }
        });

        // --- DISCONNECT ---
        socket.on('disconnect', () => {
            const userId = socket.data.userId;
            if (userId && onlineUsers.has(userId)) {
                const sockets = onlineUsers.get(userId)!;
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    onlineUsers.delete(userId);
                    io.emit('user_offline', userId);
                    console.log(`User ${userId} is now offline`);
                }
            }
            console.log('🔌 A user disconnected:', socket.id);
        });
    });
};
