import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
    try {
        console.log("Checking count...");
        const count = await prisma.feedback.count();
        console.log("Count:", count);

        console.log("Checking groupBy sentiment...");
        const sentiment = await prisma.feedback.groupBy({
            by: ['sentiment'],
            _count: true
        });
        console.log("Sentiment:", sentiment);

        console.log("Checking raw query...");
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const raw = await prisma.$queryRaw`
                SELECT 
                    DATE(submitted_at) as date,
                    sentiment,
                    COUNT(*) as count
                FROM feedback
                WHERE submitted_at >= ${thirtyDaysAgo}
                AND (${null} IS NULL OR store_id = ${null})
                GROUP BY DATE(submitted_at), sentiment
                ORDER BY date ASC
            `;
        console.log("Raw Result:", raw);

        console.log("Checking feedbackType groupBy...");
        // This relies on client update
        const types = await prisma.feedback.groupBy({
            by: ['feedbackType'],
            _count: true
        });
        console.log("Types:", types);

    } catch (e) {
        console.error("DEBUG ERROR:", e);
    } finally {
        await prisma.$disconnect();
    }
}
run();
