import { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const getAiClient = () => {
    // We instantiate the client here so it picks up the latest ENV variables 
    // without needing a server restart if the env is re-loaded.
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured in the environment.');
    }
    return new GoogleGenAI({ apiKey });
};

export const generateComment = async (req: Request, res: Response) => {
    try {
        const { postContent } = req.body;

        if (!postContent) {
            return res.status(400).json({ success: false, message: 'postContent is required' });
        }

        const ai = getAiClient();
        const prompt = `You are a friendly social media user. Write a short, engaging, and relevant comment (1-2 sentences maximum) for the following post content. Do not include quotes around the comment or prefixes like 'Here is a comment:'. Just return the comment text itself.

Post Content:
"${postContent}"`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        const generatedText = response.text?.trim() || '';

        res.status(200).json({ success: true, data: generatedText });
    } catch (error: any) {
        console.error('Error in generateComment:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate comment'
        });
    }
};

export const rewriteComment = async (req: Request, res: Response) => {
    try {
        const { draftComment } = req.body;

        if (!draftComment) {
            return res.status(400).json({ success: false, message: 'draftComment is required' });
        }

        const ai = getAiClient();
        const prompt = `You are an AI assistant helping a user write better social media comments. Rewrite the following draft comment to be polite, grammatically correct, friendly, and appropriate for a professional or public social network. Keep the core meaning the same but fix any rudeness or typos. Do not include quotes or prefixes. Just return the rewritten text itself.

Draft Comment:
"${draftComment}"`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        const rewrittenText = response.text?.trim() || '';

        res.status(200).json({ success: true, data: rewrittenText });
    } catch (error: any) {
        console.error('Error in rewriteComment:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to rewrite comment'
        });
    }
};
