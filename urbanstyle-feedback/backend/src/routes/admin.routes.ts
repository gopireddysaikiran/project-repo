import { Router, Response, NextFunction } from 'express';
import { authMiddleware, AuthRequest, authorizeRoles } from '../middleware/auth';
import { feedbackService } from '../services/feedback.service';
import { sseService } from '../services/sse.service';
import prisma from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { randomUUID } from 'crypto';

const router = Router();

// All admin routes require authentication
router.use(authMiddleware);

// Server-Sent Events stream for real-time updates
router.get('/events/stream', (req: AuthRequest, res: Response) => {
    const clientId = randomUUID();
    const userId = req.user!.userId;

    // Add client to SSE service
    sseService.addClient(clientId, res, userId);
});

// Dashboard overview stats
router.get('/dashboard/overview', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const storeId = req.user?.role === 'store_manager' ? req.user.storeId : undefined;

        const stats = await feedbackService.getDashboardStats(storeId);

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        next(error);
    }
});

// Get feedback list with filters
router.get('/feedback', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const {
            storeId,
            sentiment,
            status,
            category,
            dateFrom,
            dateTo,
            page,
            limit
        } = req.query;

        // Store managers can only see their store's feedback
        const filters: any = {};
        if (req.user?.role === 'store_manager' && req.user.storeId) {
            filters.storeId = req.user.storeId;
        } else if (storeId) {
            filters.storeId = parseInt(storeId as string);
        }

        if (sentiment) filters.sentiment = sentiment as string;
        if (status) filters.status = status as string;
        if (category) filters.category = category as string;
        if (dateFrom) filters.dateFrom = new Date(dateFrom as string);
        if (dateTo) filters.dateTo = new Date(dateTo as string);
        if (page) filters.page = parseInt(page as string);
        if (limit) filters.limit = parseInt(limit as string);

        const result = await feedbackService.getFeedbackList(filters);

        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
});

// Get single feedback detail
router.get('/feedback/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const feedback = await feedbackService.getFeedbackById(id);

        if (!feedback) {
            throw new AppError('Feedback not found', 404);
        }

        // Store managers can only view their store's feedback
        if (req.user?.role === 'store_manager' && feedback.storeId !== req.user.storeId) {
            throw new AppError('Forbidden', 403);
        }

        res.json({
            success: true,
            data: feedback
        });
    } catch (error) {
        next(error);
    }
});

// Update feedback status
router.patch('/feedback/:id/status', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['new', 'in_review', 'responded', 'resolved'].includes(status)) {
            throw new AppError('Invalid status', 400);
        }

        const feedback = await feedbackService.updateFeedbackStatus(id, status, req.user!.userId);

        res.json({
            success: true,
            message: 'Status updated successfully',
            data: feedback
        });
    } catch (error) {
        next(error);
    }
});

// Add response to feedback
router.post('/feedback/:id/respond', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const { responseText } = req.body;

        if (!responseText || responseText.length < 10) {
            throw new AppError('Response text must be at least 10 characters', 400);
        }

        const response = await feedbackService.addResponse(
            id,
            responseText,
            req.user!.fullName || req.user!.email
        );

        res.json({
            success: true,
            message: 'Response added successfully',
            data: response
        });
    } catch (error) {
        next(error);
    }
});

// Get stores (admin/manager)
router.get('/stores', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const stores = await prisma.store.findMany({
            include: {
                _count: {
                    select: { feedback: true }
                }
            },
            orderBy: { storeName: 'asc' }
        });

        res.json({
            success: true,
            data: stores
        });
    } catch (error) {
        next(error);
    }
});

// Create store (admin only)
router.post('/stores', authorizeRoles('admin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { storeCode, storeName, location, region, managerEmail } = req.body;

        const store = await prisma.store.create({
            data: {
                storeCode,
                storeName,
                location,
                region,
                managerEmail
            }
        });

        res.status(201).json({
            success: true,
            message: 'Store created successfully',
            data: store
        });
    } catch (error) {
        next(error);
    }
});

// Update store (admin only)
router.put('/stores/:id', authorizeRoles('admin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const { storeCode, storeName, location, region, managerEmail, isActive } = req.body;

        const store = await prisma.store.update({
            where: { id: parseInt(id) },
            data: {
                storeCode,
                storeName,
                location,
                region,
                managerEmail,
                isActive
            }
        });

        res.json({
            success: true,
            message: 'Store updated successfully',
            data: store
        });
    } catch (error) {
        next(error);
    }
});

// Get sentiment trends (for charts)
router.get('/dashboard/sentiment-trends', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { days = 30 } = req.query;
        const daysCount = parseInt(days as string);

        const dateFrom = new Date();
        dateFrom.setDate(dateFrom.getDate() - daysCount);

        const feedbacks = await prisma.feedback.findMany({
            where: {
                submittedAt: { gte: dateFrom },
                sentiment: { not: null }
            },
            select: {
                submittedAt: true,
                sentiment: true,
                sentimentScore: true
            },
            orderBy: { submittedAt: 'asc' }
        });

        res.json({
            success: true,
            data: feedbacks
        });
    } catch (error) {
        next(error);
    }
});

// Get users (admin only)
router.get('/users', authorizeRoles('admin'), async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const users = await prisma.user.findMany({
            include: { store: true },
            select: {
                id: true,
                email: true,
                fullName: true,
                role: true,
                isActive: true,
                lastLogin: true,
                createdAt: true,
                store: {
                    select: {
                        storeName: true
                    }
                }
            }
        });

        res.json({
            success: true,
            data: users
        });
    } catch (error) {
        next(error);
    }
});

export { router as adminRouter };
