import prisma from '../lib/prisma';
import { geminiService } from './gemini.service';
import { sseService } from './sse.service';
import { logger } from '../utils/logger';

export interface CreateFeedbackInput {
    storeCode: string;
    source?: string;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;

    // Enterprise Fields
    purchaseChannel?: string;
    productCategory?: string;
    orderIdBillNumber?: string;
    feedbackType?: string;
    experienceSentiment?: string;
    requestFollowup?: boolean | string; // Can come as string 'Yes'/'No' from form

    category: string;
    feedbackText: string;
    rating?: number;
}

export class FeedbackService {
    async createFeedback(data: CreateFeedbackInput) {
        // Find store
        const store = await prisma.store.findUnique({
            where: { storeCode: data.storeCode }
        });

        if (!store) {
            logger.warn(`Store ${data.storeCode} not found, using null`);
        }

        // Calculate initial sentiment score (simple placeholder)
        const initialScore = data.rating ? (data.rating / 5) * 100 : 50;

        // Create feedback record
        const feedback = await prisma.feedback.create({
            data: {
                storeId: store?.id || null,
                source: data.source || 'Website',
                customerName: data.customerName,
                customerEmail: data.customerEmail,
                customerPhone: data.customerPhone,

                // Enterprise Fields
                purchaseChannel: data.purchaseChannel,
                productCategory: data.productCategory,
                orderIdBillNumber: data.orderIdBillNumber,
                feedbackType: data.feedbackType || 'General',
                experienceSentiment: data.experienceSentiment,
                requestFollowup: data.requestFollowup === true || data.requestFollowup === 'Yes',

                category: data.category,
                feedbackText: data.feedbackText,
                rating: data.rating,

                sentiment: 'Pending',
                sentimentScore: initialScore,
                status: 'new',
                submittedAt: new Date()
            },
            include: {
                store: true
            }
        });

        logger.info(`Feedback created: ${feedback.id}`);

        // Broadcast new feedback to connected admin dashboards
        sseService.broadcastNewFeedback(feedback);

        // Trigger AI analysis asynchronously (don't wait)
        this.analyzeFeedbackAsync(feedback.id, data.feedbackText, data.rating || null, data.category)
            .catch(err => logger.error('Async AI analysis failed:', err));

        return feedback;
    }

    private async analyzeFeedbackAsync(
        feedbackId: string,
        feedbackText: string,
        rating: number | null,
        category: string
    ) {
        try {
            logger.info(`Starting AI analysis for feedback ${feedbackId}`);

            const analysis = await geminiService.analyzeFeedback(feedbackText, rating, category);

            const updatedFeedback = await prisma.feedback.update({
                where: { id: feedbackId },
                data: {
                    sentiment: analysis.sentiment,
                    sentimentScore: analysis.score,
                    urgencyLevel: analysis.urgency,
                    keyThemes: analysis.themes,
                    aiSummary: analysis.summary,
                    aiSuggestedResponse: analysis.suggestedResponse,
                    processedAt: new Date()
                }
            });

            logger.info(`AI analysis complete for feedback ${feedbackId}`, { sentiment: analysis.sentiment });

            // Broadcast analyzed feedback to connected dashboards
            sseService.broadcastFeedbackAnalyzed(updatedFeedback);
        } catch (error) {
            logger.error(`AI analysis failed for feedback ${feedbackId}:`, error);
        }
    }

    async getFeedbackList(filters: {
        storeId?: number;
        sentiment?: string;
        status?: string;
        category?: string;
        dateFrom?: Date;
        dateTo?: Date;
        page?: number;
        limit?: number;
    }) {
        const page = filters.page || 1;
        const limit = filters.limit || 20;
        const skip = (page - 1) * limit;

        const where: any = {};

        if (filters.storeId) where.storeId = filters.storeId;
        if (filters.sentiment) where.sentiment = filters.sentiment;
        if (filters.status) where.status = filters.status;
        if (filters.category) where.category = filters.category;
        if (filters.dateFrom || filters.dateTo) {
            where.submittedAt = {};
            if (filters.dateFrom) where.submittedAt.gte = filters.dateFrom;
            if (filters.dateTo) where.submittedAt.lte = filters.dateTo;
        }

        const [feedbacks, total] = await Promise.all([
            prisma.feedback.findMany({
                where,
                include: {
                    store: true,
                    responses: true
                },
                orderBy: { submittedAt: 'desc' },
                skip,
                take: limit
            }),
            prisma.feedback.count({ where })
        ]);

        return {
            data: feedbacks,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    async getFeedbackById(id: string) {
        const feedback = await prisma.feedback.findUnique({
            where: { id },
            include: {
                store: true,
                responses: {
                    orderBy: { createdAt: 'desc' }
                }
            }
        });

        return feedback;
    }

    async updateFeedbackStatus(id: string, status: string, userId: string) {
        return await prisma.feedback.update({
            where: { id },
            data: {
                status,
                ...(status === 'responded' && { respondedAt: new Date() })
            }
        });
    }

    async addResponse(feedbackId: string, responseText: string, respondedBy: string) {
        const response = await prisma.feedbackResponse.create({
            data: {
                feedbackId,
                responseText,
                responseChannel: 'email',
                respondedBy,
                responseType: 'manual'
            }
        });

        await prisma.feedback.update({
            where: { id: feedbackId },
            data: {
                status: 'responded',
                respondedAt: new Date()
            }
        });

        return response;
    }

    async getDashboardStats(storeId?: number) {
        const where = storeId ? { storeId } : {};

        // Date range for trends (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const [
            totalFeedback,
            sentimentCounts,
            recentFeedback,
            avgRating,
            categoryBreakdown,
            feedbackTypeBreakdown,
            channelBreakdown,
            storePerformance,
            dailyTrends,
            todayCount
        ] = await Promise.all([
            // Total feedback count
            prisma.feedback.count({ where }),

            // Sentiment distribution
            prisma.feedback.groupBy({
                by: ['sentiment'],
                where,
                _count: true
            }),

            // Recent feedback (last 10)
            prisma.feedback.findMany({
                where,
                include: { store: true },
                orderBy: { submittedAt: 'desc' },
                take: 10
            }),

            // Average rating
            prisma.feedback.aggregate({
                where: { ...where, rating: { not: null } },
                _avg: { rating: true }
            }),

            // Category breakdown
            prisma.feedback.groupBy({
                by: ['category'],
                where,
                _count: true,
                _avg: { rating: true }
            }),

            // Feedback Type breakdown
            prisma.feedback.groupBy({
                by: ['feedbackType'],
                where,
                _count: true
            }),

            // Channel breakdown
            prisma.feedback.groupBy({
                by: ['source'],
                where,
                _count: true
            }),

            // Store performance (only if admin view)
            !storeId ? prisma.feedback.groupBy({
                by: ['storeId'],
                where: { storeId: { not: null } },
                _count: true,
                _avg: { rating: true }
            }) : Promise.resolve([]),

            // Daily feedback trends (last 30 days)
            // Daily feedback trends (last 30 days)
            prisma.$queryRaw`
                SELECT 
                    DATE(submitted_at) as date,
                    sentiment,
                    COUNT(*) as count
                FROM feedback
                WHERE submitted_at >= ${thirtyDaysAgo}
                AND (${storeId || null} IS NULL OR store_id = ${storeId || null})
                GROUP BY DATE(submitted_at), sentiment
                ORDER BY date ASC
            `.then((data: any) => data.map((row: any) => ({ ...row, count: Number(row.count) }))),

            // Today's feedback count
            prisma.feedback.count({
                where: {
                    ...where,
                    submittedAt: {
                        gte: new Date(new Date().setHours(0, 0, 0, 0))
                    }
                }
            })
        ]);

        // Get store names for store performance
        let storePerformanceWithNames = [];
        if (!storeId && storePerformance.length > 0) {
            const storeIds = storePerformance.map((sp: any) => sp.storeId).filter(Boolean);
            const stores = await prisma.store.findMany({
                where: { id: { in: storeIds } },
                select: { id: true, storeName: true }
            });

            storePerformanceWithNames = storePerformance.map((sp: any) => {
                const store = stores.find(s => s.id === sp.storeId);
                return {
                    storeId: sp.storeId,
                    storeName: store?.storeName || 'Unknown',
                    count: sp._count,
                    avgRating: sp._avg?.rating || 0
                };
            });
        }

        // Calculate satisfaction score (0-100 based on 5-star rating)
        const satisfactionScore = avgRating._avg.rating
            ? Math.round((avgRating._avg.rating / 5) * 100)
            : 0;

        // Transform for Frontend
        const sentimentBreakdown = { positive: 0, neutral: 0, negative: 0, mixed: 0 };
        (sentimentCounts as any[]).forEach((item: any) => {
            if (item.sentiment && (sentimentBreakdown as any)[item.sentiment] !== undefined) {
                (sentimentBreakdown as any)[item.sentiment] = item._count;
            }
        });

        const trendMap = new Map();
        (dailyTrends as any[]).forEach((item: any) => {
            const d = new Date(item.date);
            if (!isNaN(d.getTime())) {
                const dateStr = d.toISOString().split('T')[0];
                trendMap.set(dateStr, (trendMap.get(dateStr) || 0) + Number(item.count));
            }
        });
        const trend = Array.from(trendMap.entries())
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => a.date.localeCompare(b.date));

        return {
            totalFeedback,
            sentimentBreakdown,
            recentFeedback,
            averageRating: avgRating._avg.rating || 0,
            satisfactionScore,
            categoryBreakdown,
            feedbackTypeBreakdown,
            channelBreakdown,
            storePerformance: storePerformanceWithNames,
            trend,
            todayCount
        };
    }
}

export const feedbackService = new FeedbackService();
