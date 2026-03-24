
import axios from 'axios';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

const API_URL = 'http://localhost:4000/api/chat';
const SECRET = process.env.JWT_SECRET || 'secret';

// Use dhruv's ID from previous debug output
// dhruv (e5301eb2-d862-4c78-b9e2-4fc61cb9d0dd)
const senderId = 'e5301eb2-d862-4c78-b9e2-4fc61cb9d0dd';
// Conversation with dhruv: 698d9afc9fd4294e268784bd (dhruv + nir?)
// or 698d9f44458a1313c7f9f643 (dhruv + nirmal)
const conversationId = '698d9f44458a1313c7f9f643';

const token = jwt.sign({
    id: senderId,
    username: 'dhruv',
    email: 'dhruv@example.com',
    role: 'user'
}, SECRET);

const run = async () => {
    try {
        console.log('Sending message to conversation:', conversationId);
        const res = await axios.post(`${API_URL}/conversations/${conversationId}/messages`, {
            content: 'Test message from debug script ' + new Date().toISOString()
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('Response:', res.status, res.data);
    } catch (err: any) {
        console.error('Error:', err.response ? err.response.data : err.message);
    }
};

run();
