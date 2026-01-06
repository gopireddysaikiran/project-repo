import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authService } from '../services/auth.service';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Validation schemas
const loginSchema = z.object({
    email: z.string().email('Invalid email'),
    password: z.string().min(1, 'Password is required')
});

const refreshSchema = z.object({
    refreshToken: z.string().min(1, 'Refresh token is required')
});

// Login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = loginSchema.parse(req.body);

        const result = await authService.login(email, password);

        res.json({
            success: true,
            message: 'Login successful',
            data: result
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            next(new AppError(error.errors[0].message, 400));
        } else {
            next(error);
        }
    }
});

// Refresh token
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken } = refreshSchema.parse(req.body);

        const result = await authService.refreshToken(refreshToken);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            next(new AppError(error.errors[0].message, 400));
        } else {
            next(error);
        }
    }
});

// Logout (client-side handles token removal, but we could blacklist tokens here)
router.post('/logout', (req: Request, res: Response) => {
    res.json({
        success: true,
        message: 'Logged out successfully'
    });
});

export { router as authRouter };
