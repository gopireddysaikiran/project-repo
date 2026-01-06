import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting database seed...');

    // Create admin user
    const hashedPassword = await bcrypt.hash(process.env.DEFAULT_ADMIN_PASSWORD || 'saikiran123', 12);

    const adminUser = await prisma.user.upsert({
        where: { email: process.env.DEFAULT_ADMIN_EMAIL || 'saikiran.gopireddy@pwc.com' },
        update: {},
        create: {
            email: process.env.DEFAULT_ADMIN_EMAIL || 'saikiran.gopireddy@pwc.com',
            passwordHash: hashedPassword,
            fullName: process.env.DEFAULT_ADMIN_NAME || 'Saikiran',
            role: 'admin',
            isActive: true
        }
    });

    console.log('✅ Admin user created:', adminUser.email);

    // Create sample stores
    const stores = [
        {
            storeCode: 'URB_001',
            storeName: 'UrbanStyle Downtown',
            location: '123 Main Street, New York, NY 10001',
            region: 'Northeast',
            managerEmail: 'downtown@urbanstyle.com'
        },
        {
            storeCode: 'URB_002',
            storeName: 'UrbanStyle Brooklyn',
            location: '456 Bedford Avenue, Brooklyn, NY 11249',
            region: 'Northeast',
            managerEmail: 'brooklyn@urbanstyle.com'
        },
        {
            storeCode: 'URB_003',
            storeName: 'UrbanStyle Manhattan',
            location: '789 5th Avenue, Manhattan, NY 10022',
            region: 'Northeast',
            managerEmail: 'manhattan@urbanstyle.com'
        },
        {
            storeCode: 'URB_004',
            storeName: 'UrbanStyle Los Angeles',
            location: '321 Hollywood Blvd, Los Angeles, CA 90028',
            region: 'West',
            managerEmail: 'la@urbanstyle.com'
        },
        {
            storeCode: 'URB_005',
            storeName: 'UrbanStyle Chicago',
            location: '654 Michigan Avenue, Chicago, IL 60611',
            region: 'Midwest',
            managerEmail: 'chicago@urbanstyle.com'
        }
    ];

    for (const storeData of stores) {
        const store = await prisma.store.upsert({
            where: { storeCode: storeData.storeCode },
            update: {},
            create: storeData
        });
        console.log('✅ Store created:', store.storeName);
    }

    // Create sample feedback (optional)
    const sampleFeedbacks = [
        {
            storeCode: 'URB_001',
            category: 'service',
            rating: 5,
            feedbackText: 'Amazing customer service! The staff was very helpful and friendly. I found everything I needed and more.',
            source: 'web_form',
            feedbackType: 'compliment'
        },
        {
            storeCode: 'URB_002',
            category: 'product',
            rating: 2,
            feedbackText: 'The quality of the jeans I bought was disappointing. They started fading after just one wash.',
            source: 'qr_code',
            feedbackType: 'complaint'
        },
        {
            storeCode: 'URB_003',
            category: 'store_experience',
            rating: 4,
            feedbackText: 'Great store layout and ambiance. However, it was a bit crowded during my visit.',
            source: 'web_form',
            feedbackType: 'suggestion'
        }
    ];

    for (const feedback of sampleFeedbacks) {
        const store = await prisma.store.findUnique({
            where: { storeCode: feedback.storeCode }
        });

        if (store) {
            await prisma.feedback.create({
                data: {
                    storeId: store.id,
                    source: feedback.source,
                    category: feedback.category,
                    rating: feedback.rating,
                    feedbackText: feedback.feedbackText,
                    feedbackType: feedback.feedbackType,
                    submittedAt: new Date(),
                    status: 'new'
                }
            });
            console.log('✅ Sample feedback created for:', store.storeName);
        }
    }

    console.log('🎉 Database seeding completed!');
    console.log('\n📧 Admin Login:');
    console.log(`   Email: ${adminUser.email}`);
    console.log(`   Password: ${process.env.DEFAULT_ADMIN_PASSWORD || 'saikiran123'}`);
}

main()
    .catch((e) => {
        console.error('❌ Seed error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
