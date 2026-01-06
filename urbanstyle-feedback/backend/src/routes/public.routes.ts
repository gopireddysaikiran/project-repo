import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { feedbackService } from '../services/feedback.service';
import prisma from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Rate limiting for public endpoints (10 requests per minute per IP)
const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    message: 'Too many requests from this IP, please try again later'
});

router.use(limiter);

// Validation schema for feedback submission
const feedbackSchema = z.object({
    storeCode: z.string().min(1, 'Store code is required'),
    source: z.string().default('web_form'),
    customerName: z.string().optional(),
    customerEmail: z.string().email('Invalid email').optional(),
    customerPhone: z.string().optional(),
    category: z.string().default('General'), // Simplified category
    feedbackType: z.string().default('General'), // Added feedbackType
    feedbackText: z.string().min(3, 'Feedback must be provided'), // Relaxed min length
    rating: z.number().int().min(1).max(5).optional()
});

// Get list of stores (for dropdown/QR code)
router.get('/stores', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const stores = await prisma.store.findMany({
            where: { isActive: true },
            select: {
                id: true,
                storeCode: true,
                storeName: true,
                location: true,
                region: true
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

// Submit feedback (PUBLIC - no authentication required)
router.post('/feedback', async (req: Request, res: Response, next: NextFunction) => {
    try {
        // Validate request body
        const validatedData = feedbackSchema.parse(req.body);

        // Create feedback
        const feedback = await feedbackService.createFeedback(validatedData);

        res.status(201).json({
            success: true,
            message: 'Thank you for your feedback! We appreciate your input.',
            data: {
                feedbackId: feedback.id,
                submittedAt: feedback.submittedAt
            }
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            next(new AppError(error.errors[0].message, 400));
        } else {
            next(error);
        }
    }
});

export { router as publicRouter };
