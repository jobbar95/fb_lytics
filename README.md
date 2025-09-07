# FB_lytics - Facebook Marketing Analytics SaaS

A production-ready full-stack web application for Facebook marketing analytics, built with Next.js, Prisma, and BullMQ.

## Features

- **Authentication**: Next-Auth with credentials, Google, and Facebook providers
- **Onboarding**: Multi-step flow to connect Facebook accounts and select Pages/Ad Accounts
- **Dashboard**: Drag-and-drop dashboard builder with customizable widgets
- **Data Visualization**: Recharts-based charts for timeseries data
- **Page Insights**: Data table for post metrics with sorting and filtering
- **Ad Performance**: Hierarchical tree navigation for Campaign -> Ad Set -> Ad
- **Reporting**: Automated PDF reports with email scheduling
- **Security**: Encrypted tokens, user data isolation, comprehensive error handling

## Tech Stack

- **Frontend**: Next.js 15, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Next-Auth
- **Queue**: BullMQ with Redis
- **Charts**: Recharts
- **Drag & Drop**: @dnd-kit
- **Email**: Resend
- **PDF Generation**: Puppeteer

## Prerequisites

- Node.js 18+
- PostgreSQL
- Redis (for BullMQ)
- Facebook App (for API integration)

## Setup Instructions

1. **Clone and Install Dependencies**
   ```bash
   cd fb_lytics
   npm install
   ```

2. **Environment Variables**

   Create a `.env.local` file in the root directory:

   ```env
   # Database
   DATABASE_URL="postgresql://username:password@localhost:5432/fb_lytics"

   # NextAuth
   NEXTAUTH_SECRET="your-secret-key"
   NEXTAUTH_URL="http://localhost:3000"

   # OAuth Providers
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   FACEBOOK_CLIENT_ID="your-facebook-app-id"
   FACEBOOK_CLIENT_SECRET="your-facebook-app-secret"

   # Facebook API
   FACEBOOK_APP_ID="your-facebook-app-id"
   FACEBOOK_APP_SECRET="your-facebook-app-secret"

   # Email
   RESEND_API_KEY="your-resend-api-key"

   # Redis (for BullMQ)
   REDIS_URL="redis://localhost:6379"
   ```

3. **Database Setup**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Seed Data**
   ```bash
   npx prisma db seed
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000)

## Facebook App Setup

1. Create a Facebook App at [developers.facebook.com](https://developers.facebook.com)
2. Add Facebook Login product
3. Configure OAuth redirect URIs
4. Add Marketing API product
5. Get App ID and App Secret

## Deployment

### Vercel Deployment

1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Set up PostgreSQL database (e.g., Vercel Postgres or Supabase)
4. Set up Redis (e.g., Upstash Redis)
5. Deploy

### Environment Variables for Production

Ensure all environment variables are set in your deployment platform.

## API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `GET/POST /api/auth/[...nextauth]` - NextAuth handlers

### Dashboard
- `GET /api/dashboard` - Get dashboard data
- `POST /api/dashboard/widgets` - Create dashboard widget

### Facebook Integration
- `GET /api/facebook/pages` - Get user's Facebook pages
- `GET /api/facebook/adaccounts` - Get user's ad accounts
- `POST /api/facebook/sync` - Trigger data sync

### Reports
- `GET /api/reports` - List reports
- `POST /api/reports` - Create report
- `GET /api/reports/[id]/export` - Export report data

## Database Schema

The application uses the following main models:
- `User` - User accounts
- `FacebookConnection` - Facebook OAuth connections
- `Page` - Facebook pages
- `AdAccount` - Facebook ad accounts
- `Campaign`, `AdSet`, `Ad` - Ad hierarchy
- `Post` - Facebook posts
- `PageMetric`, `AdMetric` - Analytics data
- `Dashboard`, `Report` - User configurations

## Security

- All API routes validate user sessions
- Prisma queries include `where: { userId: session.user.id }` for data isolation
- Facebook access tokens are encrypted in the database
- Passwords are hashed with bcrypt
- Comprehensive error handling prevents information leakage

## Development

### Code Quality
- ESLint for code linting
- TypeScript for type safety
- Prettier for code formatting

### Testing
```bash
npm run test
```

### Building for Production
```bash
npm run build
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support, please contact [your-email@example.com] or create an issue in the repository.
