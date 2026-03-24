
import mongoose from 'mongoose';
import { Conversation, Message } from './src/models/chat.model';
import User from './src/models/user.model';
import dotenv from 'dotenv';
import { connectDB } from './src/config/database';

dotenv.config();

const run = async () => {
    try {
        console.log('Connecting to Postgres...');
        await connectDB();

        console.log('Connecting to Mongo...');
        await mongoose.connect(process.env.MONGO_URI as string);

        console.log('Connected.');

        const users = await User.findAll();
        console.log(`Found ${users.length} users in Postgres.`);
        users.forEach(u => console.log(`- ${u.username} (${u.id})`));

        const conversations = await Conversation.find({});
        console.log(`\nFound ${conversations.length} conversations in Mongo.`);

        for (const conv of conversations) {
            console.log(`Conversation ${conv._id}:`);
            console.log(`  Participants: ${JSON.stringify(conv.participants)}`);
            console.log(`  Last Message: ${conv.lastMessage}`);
            console.log(`  Updated At: ${conv.updatedAt}`);

            const messages = await Message.find({ conversationId: conv._id }).sort({ createdAt: -1 }).limit(5);
            console.log(`  Recent Messages (${messages.length}):`);
            messages.forEach(m => {
                console.log(`    - [${m.createdAt}] ${m.senderId}: ${m.content} (ReadBy: ${m.readBy})`);
            });
        }

    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

run();
