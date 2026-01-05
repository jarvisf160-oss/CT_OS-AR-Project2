import { PrismaClient, SubscriptionPlan, Role, InvoiceStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Create Plan Limits
  console.log('📊 Creating plan limits...');
  const planLimits = await Promise.all([
    prisma.planLimits.upsert({
      where: { plan: SubscriptionPlan.FREE },
      update: {},
      create: {
        plan: SubscriptionPlan.FREE,
        maxClients: 5,
        maxInvoices: 10,
      },
    }),
    prisma.planLimits.upsert({
      where: { plan: SubscriptionPlan.PRO },
      update: {},
      create: {
        plan: SubscriptionPlan.PRO,
        maxClients: 50,
        maxInvoices: 100,
      },
    }),
    prisma.planLimits.upsert({
      where: { plan: SubscriptionPlan.BUSINESS },
      update: {},
      create: {
        plan: SubscriptionPlan.BUSINESS,
        maxClients: 999999,
        maxInvoices: 999999,
      },
    }),
  ]);
  console.log(`✅ Created ${planLimits.length} plan limits`);

  // 2. Create Demo Company
  console.log('🏢 Creating demo company...');
  const demoCompany = await prisma.company.upsert({
    where: { slug: 'demo' },
    update: {},
    create: {
      name: 'Demo Company',
      slug: 'demo',
      subscription: SubscriptionPlan.PRO,
    },
  });
  console.log(`✅ Created company: ${demoCompany.name}`);

  // 3. Create Demo Users
  console.log('👥 Creating demo users...');
  const hashedPassword = await bcrypt.hash('Demo123!', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@demo.example.com' },
    update: {},
    create: {
      email: 'admin@demo.example.com',
      password: hashedPassword,
      companyId: demoCompany.id,
      role: Role.ADMIN,
      emailVerified: true,
    },
  });

  const regularUser = await prisma.user.upsert({
    where: { email: 'user@demo.example.com' },
    update: {},
    create: {
      email: 'user@demo.example.com',
      password: hashedPassword,
      companyId: demoCompany.id,
      role: Role.USER,
      emailVerified: true,
    },
  });
  console.log(`✅ Created users: ${adminUser.email}, ${regularUser.email}`);

  // 4. Create Sample Clients
  console.log('👤 Creating sample clients...');
  const client1 = await prisma.client.create({
    data: {
      companyId: demoCompany.id,
      name: 'Acme Corporation',
      email: 'contact@acme.com',
      phone: '+1-555-0100',
      address: '123 Business St',
      city: 'New York',
      state: 'NY',
      zip: '10001',
      country: 'USA',
      taxId: 'TAX-001',
      notes: 'Important client, always pays on time',
    },
  });

  const client2 = await prisma.client.create({
    data: {
      companyId: demoCompany.id,
      name: 'Tech Startup Inc',
      email: 'billing@techstartup.io',
      phone: '+1-555-0200',
      address: '456 Innovation Ave',
      city: 'San Francisco',
      state: 'CA',
      zip: '94102',
      country: 'USA',
      taxId: 'TAX-002',
    },
  });

  const client3 = await prisma.client.create({
    data: {
      companyId: demoCompany.id,
      name: 'Global Enterprises Ltd',
      email: 'accounts@globalent.com',
      phone: '+44-20-1234-5678',
      address: '789 Commerce Rd',
      city: 'London',
      state: 'Greater London',
      zip: 'SW1A 1AA',
      country: 'UK',
      taxId: 'VAT-GB-123456789',
      notes: 'International client, requires VAT invoicing',
    },
  });
  console.log(`✅ Created 3 clients`);

  // 5. Create Sample Invoices with Items
  console.log('📄 Creating sample invoices...');

  // Invoice 1 - Paid
  const invoice1 = await prisma.invoice.create({
    data: {
      companyId: demoCompany.id,
      clientId: client1.id,
      invoiceNumber: 'INV-2024-001',
      status: InvoiceStatus.PAID,
      issueDate: new Date('2024-01-15'),
      dueDate: new Date('2024-02-15'),
      subtotal: 5000.00,
      taxRate: 10.00,
      taxAmount: 500.00,
      total: 5500.00,
      notes: 'Web development services for January 2024',
      paidAt: new Date('2024-02-10'),
      items: {
        create: [
          {
            description: 'Website Design',
            quantity: 1,
            unitPrice: 2000.00,
            amount: 2000.00,
          },
          {
            description: 'Frontend Development',
            quantity: 20,
            unitPrice: 100.00,
            amount: 2000.00,
          },
          {
            description: 'Backend Integration',
            quantity: 10,
            unitPrice: 100.00,
            amount: 1000.00,
          },
        ],
      },
    },
  });

  // Invoice 2 - Sent (Outstanding)
  const invoice2 = await prisma.invoice.create({
    data: {
      companyId: demoCompany.id,
      clientId: client2.id,
      invoiceNumber: 'INV-2024-002',
      status: InvoiceStatus.SENT,
      issueDate: new Date('2024-02-01'),
      dueDate: new Date('2024-03-01'),
      subtotal: 3500.00,
      taxRate: 8.50,
      taxAmount: 297.50,
      total: 3797.50,
      notes: 'Mobile app development - Phase 1',
      items: {
        create: [
          {
            description: 'UI/UX Design',
            quantity: 1,
            unitPrice: 1500.00,
            amount: 1500.00,
          },
          {
            description: 'Mobile Development',
            quantity: 20,
            unitPrice: 100.00,
            amount: 2000.00,
          },
        ],
      },
    },
  });

  console.log(`✅ Created 2 invoices with line items`);

  // 6. Create Sample Payments
  console.log('💳 Creating sample payments...');
  const payment1 = await prisma.payment.create({
    data: {
      invoiceId: invoice1.id,
      companyId: demoCompany.id,
      amount: 5500.00,
      paymentMethod: PaymentMethod.STRIPE,
      stripePaymentIntentId: 'pi_1234567890',
      transactionId: 'TXN-001',
      status: PaymentStatus.COMPLETED,
      processedAt: new Date('2024-02-10'),
    },
  });

  console.log(`✅ Created 1 payment`);

  console.log('');
  console.log('🎉 Seed completed successfully!');
  console.log('');
  console.log('📋 Demo Credentials:');
  console.log('   Admin: admin@demo.example.com / Demo123!');
  console.log('   User:  user@demo.example.com / Demo123!');
  console.log('');
  console.log('📊 Created:');
  console.log(`   - ${planLimits.length} plan limits`);
  console.log(`   - 1 company (${demoCompany.name})`);
  console.log(`   - 2 users`);
  console.log(`   - 3 clients`);
  console.log(`   - 2 invoices`);
  console.log(`   - 1 payment`);
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
