# Multi-Tenant SaaS Application

A production-ready multi-tenant SaaS application built with Next.js, Prisma, and PostgreSQL (Supabase).

## Features

- 🏢 Multi-tenant architecture with company isolation
- 👥 User management with role-based access (Admin, User)
- 📊 Subscription plans (FREE, PRO, BUSINESS) with usage limits
- 👤 Client management with soft deletes
- 📄 Invoice management with line items and PDF support
- 💳 Payment tracking with multiple payment methods
- 🔒 Database-level tenant isolation
- 📈 Comprehensive indexing for performance

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: PostgreSQL (Supabase)
- **ORM**: Prisma 7
- **Language**: TypeScript
- **Styling**: Tailwind CSS

## Database Schema

### Core Models

- **Company**: Multi-tenant organization with subscription plans
- **User**: Team members with role-based access
- **PlanLimits**: Subscription plan limits configuration
- **Client**: Customer records with soft delete support
- **Invoice**: Billing documents with status tracking
- **InvoiceItem**: Line items for invoices
- **Payment**: Payment records with multiple payment methods

### Enums

- `Role`: ADMIN, USER
- `SubscriptionPlan`: FREE, PRO, BUSINESS
- `CompanyStatus`: ACTIVE, SUSPENDED, CANCELLED
- `InvoiceStatus`: DRAFT, SENT, PAID, OVERDUE, CANCELLED
- `PaymentMethod`: CREDIT_CARD, BANK_TRANSFER, PAYPAL, STRIPE, CASH, OTHER
- `PaymentStatus`: PENDING, PROCESSING, COMPLETED, FAILED, REFUNDED

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- PostgreSQL database (Supabase recommended)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"
```

**Example Supabase Connection String:**
```env
DATABASE_URL="postgresql://postgres.bgzzagurfexkhjzzuzta:QPnvt8AWxg6mQhOA@aws-1-ap-northeast-2.pooler.supabase.com:5432/postgres"
```

### 3. Run Database Migrations

```bash
npx prisma migrate dev
```

This will:
- Create all database tables
- Set up indexes and constraints
- Apply the schema to your database

### 4. Seed Demo Data

```bash
npx prisma db seed
```

This creates:
- **3 subscription plan limits** (FREE, PRO, BUSINESS)
- **1 demo company** (slug: "demo")
- **2 demo users** with credentials below
- **3 sample clients**
- **2 sample invoices** with line items
- **1 sample payment**

#### Demo Credentials

| Role  | Email                     | Password  |
|-------|---------------------------|-----------|
| Admin | admin@demo.example.com    | Demo123!  |
| User  | user@demo.example.com     | Demo123!  |

### 5. Browse Database

Use Prisma Studio to browse and edit your data:

```bash
npx prisma studio
```

Open [http://localhost:5555](http://localhost:5555) in your browser.

### 6. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

## Database Management

### Generate Prisma Client

After modifying `prisma/schema.prisma`:

```bash
npx prisma generate
```

### Create New Migration

```bash
npx prisma migrate dev --name your_migration_name
```

### Reset Database (⚠️ Destructive)

```bash
npx prisma migrate reset
```

This will:
1. Drop the database
2. Create a new database
3. Run all migrations
4. Run the seed script

## Project Structure

```
├── app/                    # Next.js App Router pages
├── lib/
│   └── prisma.ts          # Prisma Client singleton
├── prisma/
│   ├── schema.prisma      # Database schema
│   ├── seed.ts            # Seed script
│   └── migrations/        # Database migrations
├── types/
│   └── index.ts          # Exported Prisma types
└── .env.local            # Environment variables (not committed)
```

## Multi-Tenant Architecture

### Tenant Isolation

All queries must filter by `companyId` to ensure data isolation:

```typescript
// ✅ Correct - Filtered by company
const clients = await prisma.client.findMany({
  where: { companyId: userCompanyId }
});

// ❌ Wrong - No company filter (security risk!)
const clients = await prisma.client.findMany();
```

### Subscription Limits

Check plan limits before creating resources:

```typescript
const limits = await prisma.planLimits.findUnique({
  where: { plan: company.subscription }
});

const currentCount = await prisma.client.count({
  where: { companyId: company.id }
});

if (currentCount >= limits.maxClients) {
  throw new Error('Subscription limit reached');
}
```

### Soft Deletes

Clients and Invoices use soft deletes for audit trails:

```typescript
// Soft delete
await prisma.client.update({
  where: { id },
  data: { isDeleted: true }
});

// Always filter out soft-deleted records
const clients = await prisma.client.findMany({
  where: {
    companyId: userCompanyId,
    isDeleted: false
  }
});
```

## Best Practices

### Financial Calculations

Always use `Decimal` type for money (never `Float`):

```typescript
import { Prisma } from '@prisma/client';

const subtotal = new Prisma.Decimal('1000.00');
const taxRate = new Prisma.Decimal('10.00');
const taxAmount = subtotal.mul(taxRate).div(100);
const total = subtotal.add(taxAmount);
```

### Indexes

The schema includes strategic indexes on:
- Foreign keys (`companyId`, `clientId`, `invoiceId`)
- Lookup fields (`email`, `slug`, `status`)
- Date fields (`issueDate`, `dueDate`)
- Soft delete flags (`isDeleted`)

### Timestamps

All models include:
- `createdAt`: Auto-set on creation
- `updatedAt`: Auto-updated on modification

## Environment Variables

| Variable      | Description                    | Required |
|--------------|--------------------------------|----------|
| DATABASE_URL | PostgreSQL connection string   | Yes      |
| NODE_ENV     | Environment (development/prod) | No       |

## Scripts

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run start            # Start production server

# Database
npx prisma generate      # Generate Prisma Client
npx prisma migrate dev   # Run migrations
npx prisma db seed       # Seed database
npx prisma studio        # Browse database

# Code Quality
npm run lint             # Run ESLint
```

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)

## Support

For issues or questions, please check the documentation or create an issue in the repository.

## License

MIT
