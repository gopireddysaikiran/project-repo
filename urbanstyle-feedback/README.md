# 🎯 UrbanStyle Feedback Insight Hub

An enterprise-ready feedback management system with AI-powered sentiment analysis.

## 📋 Features

### Public Interface (No Login Required)
- ✅ Beautiful, mobile-responsive feedback form
- ✅ QR code support for in-store feedback
- ✅ Customer rating (1-5 stars)
- ✅ Category selection
- ✅ Success confirmation

### Admin Dashboard (Login Required)
- ✅ Secure authentication with JWT
- ✅ AI-powered sentiment analysis (Google Gemini)
- ✅ Visual analytics and charts
- ✅ Feedback list with advanced filters
- ✅ Detailed feedback view with AI insights
- ✅ Store management
- ✅ User management (admin only)
- ✅ Role-based access control

## 🛠️ Technology Stack

### Backend
- Node.js 20+ with TypeScript
- Express.js
- Prisma ORM
- PostgreSQL database
- Google Gemini AI
- JWT authentication
- Winston logging

### Frontend
- React 18 with TypeScript
- Vite (build tool)
- Material-UI (components)
- React Router (routing)
- React Query (data fetching)
- Axios (HTTP client)

## 🚀 Quick Start

### Prerequisites

1. **Node.js 20+** - [Download](https://nodejs.org/)
2. **PostgreSQL 15+** - [Download](https://www.postgresql.org/download/) OR use AWS RDS
3. **Google Gemini API Key** - [Get it here](https://aistudio.google.com/app/apikey)

### Step 1: Clone/Navigate to Project

```bash
cd C:\Users\saiki\Downloads\pwc-project\urbanstyle-feedback
```

### Step 2: Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Setup environment (already configured with your API key!)
# File: .env is already created

# Generate Prisma Client
npm run db:generate

# Push database schema to PostgreSQL
npm run db:push

# Seed database with sample data
npm run db:seed

# Start backend server
npm run dev
```

**Backend will run on: http://localhost:5000**

### Step 3: Setup Frontend (In a new terminal)

```bash
cd frontend

# Install dependencies
npm install

# Start frontend dev server
npm run dev
```

**Frontend will run on: http://localhost:5173**

## 🎯 Access the Application

### Public Feedback Form
- **URL**: http://localhost:5173
- **QR Code URL**: http://localhost:5173?store=URB_001
- No login required

### Admin Dashboard
- **URL**: http://localhost:5173/admin/login
- **Email**: `saikiran.gopireddy@pwc.com`
- **Password**: `saikiran123`

## 📊 Sample Stores (for QR Codes)

| Store Code | Store Name | QR Code URL |
|------------|------------|-------------|
| URB_001 | UrbanStyle Downtown | `http://localhost:5173?store=URB_001` |
| URB_002 | UrbanStyle Brooklyn | `http://localhost:5173?store=URB_002` |
| URB_003 | UrbanStyle Manhattan | `http://localhost:5173?store=URB_003` |
| URB_004 | UrbanStyle Los Angeles | `http://localhost:5173?store=URB_004` |
| URB_005 | UrbanStyle Chicago | `http://localhost:5173?store=URB_005` |

## 🔧 PostgreSQL Setup (Local)

If you don't have PostgreSQL installed:

### Windows:
1. Download PostgreSQL from https://www.postgresql.org/download/windows/
2. Install with default settings
3. Remember the password you set for `post gres` user
4. Open pgAdmin or use command line:

```bash
# Create database
createdb urbanstyle_feedback

# OR via psql
psql -U postgres
CREATE DATABASE urbanstyle_feedback;
\q
```

5. Update `backend/.env` with your credentials:
```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/urbanstyle_feedback?schema=public"
```

## 🌐 AWS RDS Setup (Production)

1. Go to AWS Console → RDS
2. Create PostgreSQL database
3. Copy the endpoint
4. Update `backend/.env`:

```env
DATABASE_URL="postgresql://USERNAME:PASSWORD@YOUR-RDS-ENDPOINT:5432/postgres"
```

## 📁 Project Structure

```
urbanstyle-feedback/
├── backend/
│   ├── src/
│   │   ├── middleware/      # Auth, error handling
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic + AI
│   │   ├── lib/             # Prisma client
│   │   ├── utils/           # Logger, helpers
│   │   ├── prisma/          # Seed script
│   │   └── server.ts        # Main server
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   ├── .env                 # Environment config
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   ├── hooks/           # Custom hooks
│   │   └── App.tsx          # Main app
│   ├── .env                 # Frontend config
│   └── package.json
│
└── README.md
```

## 🔑 Environment Variables

### Backend (.env)
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/urbanstyle_feedback
JWT_SECRET=your-secret-key
GEMINI_API_KEY=AIzaSy... (your key)
FRONTEND_URL=http://localhost:5173
DEFAULT_ADMIN_EMAIL=saikiran.gopireddy@pwc.com
DEFAULT_ADMIN_PASSWORD=saikiran123
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000
VITE_APP_NAME=UrbanStyle Feedback Hub
```

## 🧪 Testing the Application

1. **Submit Feedback** (Public):
   - Go to http://localhost:5173
   - Fill out the form
   - Submit
   - Check backend logs for AI analysis

2. **View Dashboard** (Admin):
   - Go to http://localhost:5173/admin/login
   - Login with admin credentials
   - View feedback with AI sentiment
   - See charts and analytics

## 📱 QR Code Generation

To create QR codes for stores:

1. Use online QR generator: https://www.qr-code-generator.com/
2. Enter URL: `http://YOUR_DOMAIN/feedback?store=URB_001`
3. Download and print QR code
4. Place in store

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check if PostgreSQL is running
# Windows: Services → postgresql-x64-15

# Check if port 5000 is available
netstat -ano | findstr :5000

# Re-generate Prisma client
cd backend
npm run db:generate
```

### Frontend won't start
```bash
# Clear node_modules and reinstall
cd frontend
rm -rf node_modules
npm install
```

### Database errors
```bash
# Reset database
cd backend
npm run db:push

# Re-seed data
npm run db:seed
```

### AI analysis not working
- Check if Gemini API key is correct in `backend/.env`
- Check backend logs for errors
- Verify internet connection

## 📊 API Endpoints

### Public
- `POST /api/public/feedback` - Submit feedback
- `GET /api/public/stores` - Get store list

### Auth
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - Logout

### Admin (Requires JWT)
- `GET /api/admin/dashboard/overview` - Dashboard stats
- `GET /api/admin/feedback` - List feedback
- `GET /api/admin/feedback/:id` - Get feedback detail
- `PATCH /api/admin/feedback/:id/status` - Update status
- `POST /api/admin/feedback/:id/respond` - Add response
- `GET /api/admin/stores` - List stores
- `POST /api/admin/stores` - Create store (admin only)

## 🚀 Deployment

### Deploy to AWS EC2

1. Launch EC2 instance (Ubuntu)
2. Install Node.js and PostgreSQL
3. Clone/upload project
4. Install dependencies
5. Setup environment variables
6. Run with PM2:

```bash
npm install -g pm2
pm2 start npm --name "backend" -- run start
pm2 startup
pm2 save
```

## 📝 License

MIT

## 👤 Author

Saikiran
