import { Response } from 'express';
import { logger } from '../utils/logger';

interface SSEClient {
    id: string;
    res: Response;
    userId: string;
}

export class SSEService {
    private clients: Map<string, SSEClient> = new Map();

    /**
     * Add a new SSE client connection
     */
    addClient(clientId: string, res: Response, userId: string) {
        // Set SSE headers
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

        // Save client
        this.clients.set(clientId, { id: clientId, res, userId });

        logger.info(`SSE client connected: ${clientId} (User: ${userId})`);
        logger.info(`Total connected clients: ${this.clients.size}`);

        // Send initial connection event
        this.sendToClient(clientId, 'connected', { message: 'Connected to feedback stream' });

        // Setup heartbeat to keep connection alive
        const heartbeat = setInterval(() => {
            if (this.clients.has(clientId)) {
                this.sendToClient(clientId, 'heartbeat', { timestamp: new Date().toISOString() });
            } else {
                clearInterval(heartbeat);
            }
        }, 30000); // Every 30 seconds

        // Handle client disconnect
        res.on('close', () => {
            clearInterval(heartbeat);
            this.removeClient(clientId);
        });
    }

    /**
     * Remove a client connection
     */
    removeClient(clientId: string) {
        const client = this.clients.get(clientId);
        if (client) {
            try {
                client.res.end();
            } catch (error) {
                // Client already disconnected
            }
            this.clients.delete(clientId);
            logger.info(`SSE client disconnected: ${clientId}`);
            logger.info(`Total connected clients: ${this.clients.size}`);
        }
    }

    /**
     * Send event to a specific client
     */
    private sendToClient(clientId: string, event: string, data: any) {
        const client = this.clients.get(clientId);
        if (client) {
            try {
                const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
                client.res.write(message);
            } catch (error) {
                logger.error(`Failed to send to client ${clientId}:`, error);
                this.removeClient(clientId);
            }
        }
    }

    /**
     * Broadcast new feedback to all connected clients
     */
    broadcastNewFeedback(feedback: any) {
        logger.info(`Broadcasting new feedback ${feedback.id} to ${this.clients.size} clients`);

        const data = {
            id: feedback.id,
            storeId: feedback.storeId,
            storeName: feedback.store?.storeName,
            category: feedback.category,
            rating: feedback.rating,
            feedbackText: feedback.feedbackText,
            sentiment: feedback.sentiment,
            sentimentScore: feedback.sentimentScore,
            submittedAt: feedback.submittedAt,
            status: feedback.status
        };

        this.clients.forEach((client) => {
            this.sendToClient(client.id, 'new_feedback', data);
        });
    }

    /**
     * Broadcast feedback analysis update
     */
    broadcastFeedbackAnalyzed(feedback: any) {
        logger.info(`Broadcasting analyzed feedback ${feedback.id} to ${this.clients.size} clients`);

        const data = {
            id: feedback.id,
            sentiment: feedback.sentiment,
            sentimentScore: feedback.sentimentScore,
            urgencyLevel: feedback.urgencyLevel,
            keyThemes: feedback.keyThemes,
            aiSummary: feedback.aiSummary,
            aiSuggestedResponse: feedback.aiSuggestedResponse,
            processedAt: feedback.processedAt
        };

        this.clients.forEach((client) => {
            this.sendToClient(client.id, 'feedback_analyzed', data);
        });
    }

    /**
     * Broadcast dashboard stats update
     */
    broadcastStatsUpdate(stats: any) {
        this.clients.forEach((client) => {
            this.sendToClient(client.id, 'stats_update', stats);
        });
    }

    /**
     * Get number of connected clients
     */
    getClientCount(): number {
        return this.clients.size;
    }
}

export const sseService = new SSEService();
