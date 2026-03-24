
import axios from 'axios';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

const API_URL = 'http://localhost:4000/api/chat';
const SECRET = process.env.JWT_SECRET || 'secret';

// Use same user ID as before
const userId = 'e5301eb2-d862-4c78-b9e2-4fc61cb9d0dd';

const token = jwt.sign({
    id: userId,
    username: 'dhruv',
    email: 'dhruv@example.com',
    role: 'user'
}, SECRET);

const run = async () => {
    try {
        console.log('Fetching conversations...');
        const res = await axios.get(`${API_URL}/conversations`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('Status:', res.status);
        console.log('Conversations Found:', res.data.length);

        res.data.forEach((c: any, i: number) => {
            console.log(`\nConversation ${i}:`, c.id);
            console.log('  lastMessage:', JSON.stringify(c.lastMessage, null, 2));
            if (c.lastMessage) {
                console.log('  createdAt Type:', typeof c.lastMessage.createdAt);
                console.log('  createdAt Value:', c.lastMessage.createdAt);
            }
        });

    } catch (err: any) {
        console.error('Error:', err.response ? err.response.data : err.message);
    }
};

run();
