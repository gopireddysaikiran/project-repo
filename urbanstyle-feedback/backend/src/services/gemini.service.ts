import { GoogleGenerativeAI } from '@google/generative-ai';
import { logger } from '../utils/logger';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export interface SentimentResult {
    sentiment: 'positive' | 'negative' | 'neutral' | 'mixed';
    score: number; // -1.0 to 1.0
    urgency: 'low' | 'medium' | 'high' | 'critical';
    themes: string[];
    summary: string;
    suggestedResponse: string;
}

export class GeminiService {
    private model;

    constructor() {
        this.model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    }

    async analyzeFeedback(
        feedbackText: string,
        rating: number | null,
        category: string
    ): Promise<SentimentResult> {
        try {
            const prompt = `You are an AI assistant analyzing customer feedback for a retail store.

Analyze this customer feedback and provide a JSON response:

Feedback Text: "${feedbackText}"
Rating: ${rating ? `${rating}/5 stars` : 'Not provided'}
Category: ${category}

Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "sentiment": "positive" or "negative" or "neutral" or "mixed",
  "score": number between -1.0 and 1.0 (negative=-1, neutral=0, positive=+1),
  "urgency": "low" or "medium" or "high" or "critical",
  "themes": ["theme1", "theme2", "theme3"],
  "summary": "Brief 1-2 sentence summary of the feedback",
  "suggestedResponse": "Professional, empathetic response (2-3 sentences)"
}

Guidelines:
- sentiment: Overall tone of the feedback
- score: Precise sentiment score
- urgency: How quickly this needs attention
- themes: Key topics mentioned (e.g., "product_quality", "staff_behavior", "pricing")
- summary: Concise summary for admin dashboard
- suggestedResponse: Polite, actionable response to send to customer

Return ONLY the JSON object:`;

            const result = await this.model.generateContent(prompt);
            const response = result.response;
            const text = response.text();

            logger.debug('Gemini raw response:', { text });

            // Clean the response (remove markdown code blocks if present)
            let cleanedText = text.trim();
            if (cleanedText.startsWith('```json')) {
                cleanedText = cleanedText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            } else if (cleanedText.startsWith('```')) {
                cleanedText = cleanedText.replace(/```\n?/g, '');
            }

            const analysis = JSON.parse(cleanedText);

            // Validate the response structure
            if (!analysis.sentiment || !analysis.themes || !analysis.summary) {
                throw new Error('Invalid AI response structure');
            }

            return analysis as SentimentResult;
        } catch (error) {
            logger.error('Gemini API error:', error);

            // Fallback response if AI fails
            return {
                sentiment: rating && rating >= 4 ? 'positive' : rating && rating <= 2 ? 'negative' : 'neutral',
                score: rating ? (rating - 3) / 2 : 0,
                urgency: rating && rating <= 2 ? 'high' : 'low',
                themes: [category],
                summary: feedbackText.substring(0, 100) + '...',
                suggestedResponse: 'Thank you for your feedback. We appreciate you taking the time to share your experience with us.'
            };
        }
    }

    async generateSummary(feedbackList: Array<{
        feedbackText: string;
        sentiment: string;
        rating: number | null;
    }>): Promise<string> {
        try {
            const feedbackSummary = feedbackList.slice(0, 10).map((f, i) =>
                `${i + 1}. [${f.sentiment}] ${f.rating ? f.rating + ' stars' : 'No rating'} - ${f.feedbackText.substring(0, 100)}`
            ).join('\n');

            const prompt = `Summarize these customer feedback items for a retail store manager:

${feedbackSummary}

Provide a brief summary (3-4 sentences) highlighting:
1. Overall sentiment trend
2. Common themes
3. Key concerns or praises
4. Recommended actions

Summary:`;

            const result = await this.model.generateContent(prompt);
            return result.response.text();
        } catch (error) {
            logger.error('Summary generation error:', error);
            return 'Unable to generate summary at this time.';
        }
    }
}

export const geminiService = new GeminiService();
