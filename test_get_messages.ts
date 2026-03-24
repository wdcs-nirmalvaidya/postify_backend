
import axios from 'axios';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

const API_URL = 'http://localhost:4000/api/chat';
const SECRET = process.env.JWT_SECRET || 'secret';

// Use dhruv's ID from previous debug output
const userId = 'e5301eb2-d862-4c78-b9e2-4fc61cb9d0dd';
const conversationId = '698d9f44458a1313c7f9f643';

const token = jwt.sign({
    id: userId,
    username: 'dhruv',
    email: 'dhruv@example.com',
    role: 'user'
}, SECRET);

const run = async () => {
    try {
        console.log('Fetching messages for conversation:', conversationId);
        const res = await axios.get(`${API_URL}/conversations/${conversationId}/messages`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('Status:', res.status);
        console.log('Messages Found:', res.data.length);
        if (res.data.length > 0) {
            console.log('Last Message:', res.data[res.data.length - 1]);
        }
    } catch (err: any) {
        console.error('Error:', err.response ? err.response.data : err.message);
    }
};

run();
