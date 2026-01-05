# Prisma Setup Summary

This document provides a quick reference for the Prisma setup in this project.

## ✅ Completed Setup

### 1. Dependencies Installed
- `@prisma/client` (7.2.0)
- `@prisma/adapter-pg` (PostgreSQL adapter for Prisma 7)
- `prisma` (7.2.0)
- `pg` (PostgreSQL driver)
- `bcryptjs` (for password hashing in seeds)
- Development dependencies: `ts-node`, `@types/pg`, `@types/bcryptjs`, `dotenv`

### 2. Configuration Files

#### `.env` and `.env.local`
```env
DATABASE_URL="postgresql://postgres.bgzzagurfexkhjzzuzta:QPnvt8AWxg6mQhOA@aws-1-ap-northeast-2.pooler.supabase.com:5432/postgres"
```

#### `prisma.config.ts`
- Configured with database URL from environment
- Migration path: `prisma/migrations`
- Seed command: `ts-node prisma/seed.ts`

#### `prisma/schema.prisma`
Complete multi-tenant schema with 7 models and 6 enums.

### 3. Database Schema

#### Models (7)
1. **Company** - Multi-tenant organizations
2. **User** - Team members with roles
3. **PlanLimits** - Subscription plan configurations
4. **Client** - Customer records
5. **Invoice** - Billing documents
6. **InvoiceItem** - Invoice line items
7. **Payment** - Payment records

#### Enums (6)
- `Role`: ADMIN, USER
- `SubscriptionPlan`: FREE, PRO, BUSINESS
- `CompanyStatus`: ACTIVE, SUSPENDED, CANCELLED
- `InvoiceStatus`: DRAFT, SENT, PAID, OVERDUE, CANCELLED
- `PaymentMethod`: CREDIT_CARD, BANK_TRANSFER, PAYPAL, STRIPE, CASH, OTHER
- `PaymentStatus`: PENDING, PROCESSING, COMPLETED, FAILED, REFUNDED

### 4. Key Features

#### Multi-Tenant Isolation
- All tenant-specific models include `companyId`
- Indexed for performance
- Cascade delete on company removal

#### Soft Deletes
- Clients and Invoices have `isDeleted` flag
- Maintains audit trail
- Indexed for query performance

#### Financial Precision
- All monetary fields use `Decimal(10, 2)`
- Never uses Float for money
- Proper tax calculations

#### Comprehensive Indexing
- Foreign keys: `companyId`, `clientId`, `invoiceId`
- Lookup fields: `email`, `slug`
- Status fields: `status`, `isDeleted`
- Date fields: `issueDate`, `dueDate`

### 5. Migration

**Migration**: `20260105133203_init`
- Created all tables
- Created all enums
- Added all indexes
- Set up foreign key constraints

### 6. Seed Data

Successfully seeded:
- 3 plan limits (FREE: 5/10, PRO: 50/100, BUSINESS: unlimited)
- 1 demo company (slug: "demo", PRO subscription)
- 2 demo users:
  - `admin@demo.example.com` / `Demo123!` (ADMIN)
  - `user@demo.example.com` / `Demo123!` (USER)
- 3 sample clients (Acme, Tech Startup, Global Enterprises)
- 2 sample invoices (1 paid, 1 sent)
- 1 sample payment

### 7. Prisma Client (`lib/prisma.ts`)

Configured with:
- PostgreSQL adapter (required for Prisma 7)
- Connection pooling via `pg`
- Singleton pattern for Next.js
- Development logging (query, error, warn)
- Production logging (error only)

### 8. Type Exports (`types/index.ts`)

Exports all enums and types for use throughout the application.

### 9. Git Configuration

`.gitignore` properly configured to exclude:
- `.env`, `.env.local`, `.env*.local`
- `node_modules/`
- `.prisma/`

## 🔧 Common Commands

```bash
# Generate Prisma Client after schema changes
npx prisma generate

# Create and apply a new migration
npx prisma migrate dev --name migration_name

# Apply migrations in production
npx prisma migrate deploy

# Seed the database
npx prisma db seed

# Browse database with Prisma Studio
npx prisma studio

# Reset database (⚠️ destructive)
npx prisma migrate reset

# Pull schema from existing database
npx prisma db pull

# Push schema without migration
npx prisma db push
```

## 📚 Usage Examples

### Import Prisma Client
```typescript
import { prisma } from '@/lib/prisma';
```

### Import Types
```typescript
import type { Company, User, Invoice } from '@/types';
import { Role, SubscriptionPlan, InvoiceStatus } from '@/types';
```

### Query with Multi-Tenant Isolation
```typescript
// Always filter by companyId!
const clients = await prisma.client.findMany({
  where: {
    companyId: user.companyId,
    isDeleted: false, // Don't forget soft deletes
  },
});
```

### Create Invoice with Items
```typescript
const invoice = await prisma.invoice.create({
  data: {
    companyId: user.companyId,
    clientId: client.id,
    invoiceNumber: 'INV-2024-001',
    status: 'DRAFT',
    dueDate: new Date('2024-12-31'),
    subtotal: 1000.00,
    taxRate: 10.00,
    taxAmount: 100.00,
    total: 1100.00,
    items: {
      create: [
        {
          description: 'Consulting Services',
          quantity: 10,
          unitPrice: 100.00,
          amount: 1000.00,
        },
      ],
    },
  },
  include: {
    items: true,
  },
});
```

### Check Subscription Limits
```typescript
const company = await prisma.company.findUnique({
  where: { id: user.companyId },
});

const limits = await prisma.planLimits.findUnique({
  where: { plan: company.subscription },
});

const clientCount = await prisma.client.count({
  where: {
    companyId: user.companyId,
    isDeleted: false,
  },
});

if (clientCount >= limits.maxClients) {
  throw new Error('Client limit reached. Please upgrade your plan.');
}
```

## ⚠️ Important Notes

1. **Always filter by `companyId`** for multi-tenant isolation
2. **Use `isDeleted: false`** when querying clients/invoices
3. **Use `Decimal`** type for all financial calculations
4. **Test queries** to ensure proper indexes are being used
5. **Environment variables** are loaded via `dotenv/config` in Prisma 7
6. **PostgreSQL adapter** is required for Prisma Client in Prisma 7

## 🎯 Next Steps

1. Implement authentication system
2. Add API routes for CRUD operations
3. Build frontend components
4. Add validation with Zod
5. Implement Row-Level Security (RLS) in Supabase
6. Add rate limiting and API protection
7. Set up monitoring and error tracking

## 📖 Resources

- [Prisma 7 Documentation](https://www.prisma.io/docs)
- [PostgreSQL Adapter Guide](https://www.prisma.io/docs/orm/overview/databases/postgresql)
- [Supabase Documentation](https://supabase.com/docs)
- [Multi-Tenant Best Practices](https://www.prisma.io/docs/guides/database/multi-tenancy)
