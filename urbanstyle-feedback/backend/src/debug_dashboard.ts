import { feedbackService } from './services/feedback.service';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function run() {
    try {
        console.log("🔍 Invoking getDashboardStats(null)...");
        const stats = await feedbackService.getDashboardStats(undefined);

        console.log("✅ Success! Stats received:");
        console.log("Total Feedback:", stats.totalFeedback);
        console.log("Average Rating:", stats.averageRating); // Check key name
        console.log("Sentiment Breakdown:", JSON.stringify(stats.sentimentBreakdown, null, 2));
        console.log("Trend Data:", JSON.stringify(stats.trend, null, 2));
        console.log("Full Object Keys:", Object.keys(stats));

    } catch (e: any) {
        console.error("❌ CRITICAL ERROR in getDashboardStats:", e);
        if (e.meta) console.error("Prisma Meta:", e.meta);
        console.error(e.stack);
    } finally {
        await prisma.$disconnect();
    }
}
run();
