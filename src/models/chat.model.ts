import mongoose, { Schema, Document } from 'mongoose';

export interface IReaction {
    userId: string;
    emoji: string;
}

export interface IReadBy {
    userId: string;
    readAt: Date;
}

export interface IMessage extends Document {
    conversationId: mongoose.Types.ObjectId;
    senderId: string;
    content?: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'audio' | null;
    readBy: IReadBy[];
    reactions: IReaction[];
    deletedFor: string[];
    deletedForEveryone: boolean;
    createdAt: Date;
}

export interface IConversation extends Document {
    participants: string[];
    lastMessage?: string;
    lastMessageId?: mongoose.Types.ObjectId;
    updatedAt: Date;
}

const MessageSchema: Schema = new Schema({
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    senderId: { type: String, required: true },
    content: { type: String, default: null },
    mediaUrl: { type: String, default: null },
    mediaType: { type: String, enum: ['image', 'audio', null], default: null },
    readBy: [{ userId: String, readAt: { type: Date, default: Date.now } }],
    reactions: [{ userId: String, emoji: String }],
    deletedFor: [{ type: String }],
    deletedForEveryone: { type: Boolean, default: false },
}, { timestamps: true });

const ConversationSchema: Schema = new Schema({
    participants: [{ type: String, required: true }],
    lastMessage: { type: String },
    lastMessageId: { type: Schema.Types.ObjectId, ref: 'Message' },
}, { timestamps: true });

export const Message = mongoose.model<IMessage>('Message', MessageSchema);
export const Conversation = mongoose.model<IConversation>('Conversation', ConversationSchema);
