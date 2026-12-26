import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  adminUsers,
  auditLogs,
  branches,
  branchWhatsappSettings,
  categories,
  contactMessages,
  customers,
  mediaUploads,
  offers,
  orderItems,
  orders,
  productImages,
  products,
  websiteSettings,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  buildArabicOrderWhatsAppMessage,
  buildWhatsAppUrl,
  isSafeHttpUrl,
  isValidWhatsAppNumber,
  maskPhoneNumber,
  normalizeWhatsAppNumber,
} from './src/lib/whatsapp.ts';
import { registerExpansionRoutes } from './src/server/expansionRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Security headers (no X-Frame-Options to remain compatible with preview iframe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'تم تجاوز الحد المسموح للطلبات مؤقتًا. يرجى المحاولة بعد قليل.',
  },
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'تم إرسال عدد كبير من الرسائل. يرجى الانتظار قليلاً.',
  },
});

const adminLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

// Safe image upload validation (JPEG, PNG, WebP, GIF magic bytes check)
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
});

function detectImageMime(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return 'image/gif';
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

async function logAudit(
  req: AuthRequest,
  action: string,
  entityType: string,
  entityId: string | number = '',
  details: Record<string, unknown> = {},
) {
  try {
    await db.insert(auditLogs).values({
      adminUserId: req.adminUser?.id ?? null,
      actorEmail: req.adminUser?.email ?? req.user?.email ?? 'system',
      action,
      entityType,
      entityId: String(entityId),
      detailsJson: JSON.stringify(details),
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = await db.select().from(websiteSettings);
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.valueText;
  }
  return map;
}

function generateSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  const suffix = crypto.randomBytes(2).toString('hex');
  return cleaned ? `${cleaned}-${suffix}` : `item-${suffix}`;
}

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear().toString().slice(-2);
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MR-${y}${m}${d}-${rand}`;
}

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

// =========================================================================
// PUBLIC MEDIA SERVING (Persistent PostgreSQL image storage)
// =========================================================================
app.get('/api/media/:id', async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid media ID' });
    return;
  }
  try {
    const [media] = await db
      .select()
      .from(mediaUploads)
      .where(eq(mediaUploads.id, id))
      .limit(1);
    if (!media) {
      res.status(404).send('Not found');
      return;
    }
    const buf = Buffer.from(media.dataBase64, 'base64');
    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(buf);
  } catch (err) {
    console.error('Failed to serve media:', err);
    res.status(500).send('Internal error');
  }
});

// =========================================================================
// PUBLIC STOREFRONT API
// =========================================================================
app.get('/api/public/bootstrap', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();

    const [settingsMap, branchRows, waRows, catRows, prodRows, offerRows] =
      await Promise.all([
        getSettingsMap(),
        db.select().from(branches).orderBy(asc(branches.sortOrder), asc(branches.id)),
        db.select().from(branchWhatsappSettings),
        db
          .select()
          .from(categories)
          .where(eq(categories.isActive, true))
          .orderBy(asc(categories.sortOrder), asc(categories.id)),
        db
          .select()
          .from(products)
          .where(eq(products.isVisible, true))
          .orderBy(asc(products.sortOrder), asc(products.id)),
        db
          .select()
          .from(offers)
          .where(eq(offers.isActive, true))
          .orderBy(asc(offers.sortOrder), asc(offers.id)),
      ]);

    const waByBranch = new Map(waRows.map((w) => [w.branchId, w]));
    const catById = new Map(catRows.map((c) => [c.id, c]));

    const publicBranches = branchRows.map((b) => {
      const wa = waByBranch.get(b.id);
      const validNum = wa?.whatsappNumber ? isValidWhatsAppNumber(wa.whatsappNumber) : false;
      const configured = Boolean(wa?.isConfigured && validNum);
      const enabled = Boolean(wa?.isEnabled);
      return {
        id: b.id,
        slug: b.slug,
        nameAr: b.nameAr,
        nameEn: b.nameEn,
        addressAr: b.addressAr,
        addressEn: b.addressEn,
        phone: b.phone,
        mapsUrl: b.mapsUrl,
        openingHoursAr: b.openingHoursAr,
        openingHoursEn: b.openingHoursEn,
        isAcceptingOrders: b.isAcceptingOrders,
        sortOrder: b.sortOrder,
        whatsappConfigured: configured,
        whatsappEnabled: enabled,
        whatsappReady: configured && enabled && b.isAcceptingOrders,
      };
    });

    const publicProducts = prodRows.map((p) => {
      const cat = catById.get(p.categoryId);
      return {
        ...p,
        categoryNameAr: cat?.nameAr ?? '',
        categoryNameEn: cat?.nameEn ?? '',
      };
    });

    res.json({
      settings: settingsMap,
      branches: publicBranches,
      categories: catRows,
      products: publicProducts,
      offers: offerRows,
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'تعذر تحميل بيانات المطعم حاليًا.' });
  }
});

const createOrderSchema = z.object({
  branchId: z.number().int().positive(),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(6).max(30),
  fulfillmentType: z.enum(['delivery', 'pickup']),
  deliveryAddress: z.string().trim().max(400).optional().default(''),
  customerNotes: z.string().trim().max(600).optional().default(''),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
        itemNotes: z.string().trim().max(250).optional().default(''),
      }),
    )
    .min(1)
    .max(40),
});

app.post('/api/public/orders', orderLimiter, async (req: Request, res: Response) => {
  try {
    await ensureSeeded();

    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'بيانات الطلب غير مكتملة أو غير صالحة.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const input = parsed.data;
    if (input.fulfillmentType === 'delivery' && input.deliveryAddress.trim().length < 4) {
      res.status(400).json({
        error: 'يرجى إدخال عنوان التوصيل عند اختيار خدمة التوصيل.',
      });
      return;
    }

    const settingsMap = await getSettingsMap();
    if (settingsMap.ordering_enabled === 'false') {
      res.status(409).json({
        code: 'ORDERING_PAUSED',
        error: 'نعتذر، استقبال الطلبات الإلكترونية متوقف مؤقتًا.',
      });
      return;
    }

    // Check chosen branch
    const [branch] = await db
      .select()
      .from(branches)
      .where(eq(branches.id, input.branchId))
      .limit(1);

    if (!branch) {
      res.status(404).json({ error: 'الفرع المختار غير موجود.' });
      return;
    }

    if (!branch.isAcceptingOrders) {
      res.status(409).json({
        code: 'BRANCH_CLOSED',
        error: `نعتذر، ${branch.nameAr} لا يستقبل طلبات جديدة حاليًا.`,
      });
      return;
    }

    // STRICT BRANCH WHATSAPP ROUTING CHECK
    const [waSetting] = await db
      .select()
      .from(branchWhatsappSettings)
      .where(eq(branchWhatsappSettings.branchId, branch.id))
      .limit(1);

    const normalizedWa = waSetting?.whatsappNumber
      ? normalizeWhatsAppNumber(waSetting.whatsappNumber)
      : '';
    const isWaReady =
      Boolean(waSetting?.isConfigured) &&
      Boolean(waSetting?.isEnabled) &&
      isValidWhatsAppNumber(normalizedWa);

    if (!isWaReady) {
      res.status(409).json({
        code: 'WHATSAPP_NOT_CONFIGURED',
        error: `نعتذر، رقم واتساب (${branch.nameAr}) غير مضبوط أو معطّل حاليًا في النظام. لم يتم إرسال الطلب لضمان عدم توجيهه إلى رقم خاطئ. يرجى المحاولة لاحقًا أو اختيار الفرع الآخر إن كان متاحًا.`,
        errorEn: `Sorry, WhatsApp ordering for ${branch.nameEn} is not configured or temporarily disabled. No order was routed to avoid sending it to an incorrect number.`,
      });
      return;
    }

    // Server-side price & availability verification
    const requestedProductIds = [...new Set(input.items.map((i) => i.productId))];
    const dbProducts = await db
      .select()
      .from(products)
      .where(inArray(products.id, requestedProductIds));
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const computedItems: Array<{
      productId: number;
      productNameArSnapshot: string;
      productNameEnSnapshot: string;
      unitPriceYerSnapshot: number;
      quantity: number;
      lineTotalYer: number;
      itemNotes: string;
    }> = [];

    let subtotalYer = 0;

    for (const item of input.items) {
      const prod = productMap.get(item.productId);
      if (!prod || !prod.isVisible || !prod.isAvailable) {
        res.status(400).json({
          error: 'أحد الأصناف المختارة غير متوفر حاليًا. يرجى تحديث السلة.',
        });
        return;
      }
      if (prod.priceYer <= 0 || !prod.priceConfirmed) {
        res.status(400).json({
          error: `سعر الصنف "${prod.nameAr}" قيد الاعتماد من الإدارة ولا يمكن طلبه إلكترونيًا قبل اعتماد السعر الرسمي.`,
        });
        return;
      }
      const lineTotal = prod.priceYer * item.quantity;
      subtotalYer += lineTotal;
      computedItems.push({
        productId: prod.id,
        productNameArSnapshot: prod.nameAr,
        productNameEnSnapshot: prod.nameEn,
        unitPriceYerSnapshot: prod.priceYer,
        quantity: item.quantity,
        lineTotalYer: lineTotal,
        itemNotes: item.itemNotes.trim(),
      });
    }

    const configuredDeliveryFee = Math.max(
      0,
      parseInt(settingsMap.delivery_fee_yer || '0', 10) || 0,
    );
    const deliveryFeeYer = input.fulfillmentType === 'delivery' ? configuredDeliveryFee : 0;
    const totalYer = subtotalYer + deliveryFeeYer;

    const orderNumber = generateOrderNumber();
    const maskedTarget = maskPhoneNumber(normalizedWa);

    // Transaction: upsert customer, insert order, insert snapshotted order_items
    const createdOrder = await db.transaction(async (tx) => {
      const [cust] = await tx
        .insert(customers)
        .values({
          fullName: input.customerName,
          phone: input.customerPhone,
          defaultAddress:
            input.fulfillmentType === 'delivery' ? input.deliveryAddress : '',
          totalOrders: 1,
        })
        .onConflictDoUpdate({
          target: customers.phone,
          set: {
            fullName: input.customerName,
            defaultAddress:
              input.fulfillmentType === 'delivery'
                ? input.deliveryAddress
                : sql`${customers.defaultAddress}`,
            totalOrders: sql`${customers.totalOrders} + 1`,
            updatedAt: new Date(),
          },
        })
        .returning();

      const [ord] = await tx
        .insert(orders)
        .values({
          orderNumber,
          branchId: branch.id,
          customerId: cust?.id ?? null,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          fulfillmentType: input.fulfillmentType,
          deliveryAddress:
            input.fulfillmentType === 'delivery' ? input.deliveryAddress : '',
          customerNotes: input.customerNotes,
          subtotalYer,
          deliveryFeeYer,
          totalYer,
          status: 'pending',
          whatsappSentAttempt: true,
          whatsappTargetMasked: maskedTarget,
        })
        .returning();

      const itemRows = computedItems.map((ci) => ({
        orderId: ord.id,
        ...ci,
      }));
      const insertedItems = await tx.insert(orderItems).values(itemRows).returning();

      return { ...ord, items: insertedItems };
    });

    const whatsappMessage = buildArabicOrderWhatsAppMessage({
      orderNumber: createdOrder.orderNumber,
      customerName: createdOrder.customerName,
      customerPhone: createdOrder.customerPhone,
      branchNameAr: branch.nameAr,
      fulfillmentType: input.fulfillmentType,
      deliveryAddress: createdOrder.deliveryAddress,
      customerNotes: createdOrder.customerNotes,
      items: computedItems.map((ci) => ({
        nameAr: ci.productNameArSnapshot,
        quantity: ci.quantity,
        unitPriceYer: ci.unitPriceYerSnapshot,
        lineTotalYer: ci.lineTotalYer,
        itemNotes: ci.itemNotes,
      })),
      subtotalYer,
      deliveryFeeYer,
      totalYer,
    });

    const whatsappUrl = buildWhatsAppUrl(normalizedWa, whatsappMessage);

    res.status(201).json({
      order: {
        ...createdOrder,
        branchNameAr: branch.nameAr,
        branchNameEn: branch.nameEn,
        branchSlug: branch.slug,
      },
      whatsappUrl,
      whatsappMessage,
    });
  } catch (err) {
    console.error('Order creation failed:', err);
    res.status(500).json({ error: 'تعذر حفظ الطلب حاليًا. يرجى المحاولة مجددًا.' });
  }
});

app.get('/api/public/orders/:orderNumber', async (req: Request, res: Response) => {
  try {
    const rawNum = (req.params.orderNumber || '').trim().toUpperCase().replace(/^#/, '');
    if (!/^MR-\d{6}-[A-Z0-9]{4}$/.test(rawNum)) {
      res.status(400).json({ error: 'رقم الطلب غير صحيح.' });
      return;
    }

    const [ord] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, rawNum))
      .limit(1);

    if (!ord) {
      res.status(404).json({ error: 'لم يتم العثور على طلب بهذا الرقم.' });
      return;
    }

    const [branch] = await db
      .select({
        nameAr: branches.nameAr,
        nameEn: branches.nameEn,
        slug: branches.slug,
        phone: branches.phone,
        addressAr: branches.addressAr,
        addressEn: branches.addressEn,
      })
      .from(branches)
      .where(eq(branches.id, ord.branchId))
      .limit(1);

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, ord.id));

    res.json({
      order: {
        id: ord.id,
        orderNumber: ord.orderNumber,
        branchId: ord.branchId,
        branchNameAr: branch?.nameAr ?? '',
        branchNameEn: branch?.nameEn ?? '',
        branchSlug: branch?.slug ?? '',
        customerName: ord.customerName,
        customerPhone: maskPhoneNumber(ord.customerPhone),
        fulfillmentType: ord.fulfillmentType,
        deliveryAddress: ord.deliveryAddress,
        customerNotes: ord.customerNotes,
        subtotalYer: ord.subtotalYer,
        deliveryFeeYer: ord.deliveryFeeYer,
        totalYer: ord.totalYer,
        status: ord.status,
        whatsappTargetMasked: ord.whatsappTargetMasked,
        createdAt: ord.createdAt,
        updatedAt: ord.updatedAt,
        items,
      },
    });
  } catch (err) {
    console.error('Order lookup error:', err);
    res.status(500).json({ error: 'تعذر جلب حالة الطلب.' });
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  branchSlug: z.string().trim().max(40).optional().default(''),
  message: z.string().trim().min(5).max(1500),
});

app.post('/api/public/contact', contactLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'يرجى تعبئة جميع الحقول المطلوبة بشكل صحيح.' });
      return;
    }
    const [msg] = await db.insert(contactMessages).values(parsed.data).returning();
    res.status(201).json({ message: msg });
  } catch (err) {
    console.error('Contact form error:', err);
    res.status(500).json({ error: 'تعذر إرسال الرسالة حاليًا.' });
  }
});

// =========================================================================
// ADMIN AUTH & BOOTSTRAP
// =========================================================================
app.use('/api/admin', adminLimiter);

app.get('/api/admin/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const uid = req.user!.uid;
    const email = (req.user!.email ?? '').toLowerCase();

    const allAdminsCount = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(adminUsers);
    const totalAdmins = allAdminsCount[0]?.count ?? 0;

    let [admin] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.uid, uid))
      .limit(1);

    if (!admin && email) {
      const [invited] = await db
        .select()
        .from(adminUsers)
        .where(sql`lower(${adminUsers.email}) = ${email}`)
        .limit(1);
      if (invited) {
        const [linked] = await db
          .update(adminUsers)
          .set({
            uid,
            displayName: req.user!.name || invited.displayName,
            lastLoginAt: new Date(),
          })
          .where(eq(adminUsers.id, invited.id))
          .returning();
        admin = linked;
      }
    }

    const ownerEnv = (process.env['ADMIN_OWNER_EMAIL'] ?? '').trim().toLowerCase();
    const needsBootstrap =
      totalAdmins === 0 || (Boolean(ownerEnv) && email === ownerEnv && !admin);

    res.json({
      isAdmin: Boolean(admin && admin.isActive),
      needsBootstrap: !admin && needsBootstrap,
      adminUser: admin
        ? {
            id: admin.id,
            uid: admin.uid,
            email: admin.email,
            displayName: admin.displayName,
            role: admin.role,
            isActive: admin.isActive,
          }
        : null,
      email: req.user!.email ?? '',
      displayName: req.user!.name ?? '',
    });
  } catch (err) {
    console.error('Admin /me error:', err);
    res.status(500).json({ error: 'تعذر التحقق من صلاحيات الحساب.' });
  }
});

app.post('/api/admin/bootstrap', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const uid = req.user!.uid;
    const email = (req.user!.email ?? '').trim().toLowerCase();
    const displayName = req.user!.name ?? email;
    const ownerEnv = (process.env['ADMIN_OWNER_EMAIL'] ?? '').trim().toLowerCase();

    if (!email) {
      res.status(400).json({ error: 'حساب Google لا يحتوي على بريد إلكتروني.' });
      return;
    }

    const result = await db.transaction(async (tx) => {
      const existing = await tx.select({ id: adminUsers.id }).from(adminUsers).limit(1);
      if (existing.length > 0 && (!ownerEnv || email !== ownerEnv)) {
        return { error: 'تم إعداد حساب المدير الرئيسي مسبقًا. اطلب إضافة حسابك من المسؤول.' };
      }

      const [created] = await tx
        .insert(adminUsers)
        .values({
          uid,
          email,
          displayName,
          role: 'super_admin',
          isActive: true,
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: adminUsers.email,
          set: { uid, displayName, role: 'super_admin', isActive: true, lastLoginAt: new Date() },
        })
        .returning();

      return { adminUser: created };
    });

    if ('error' in result) {
      res.status(403).json({ error: result.error });
      return;
    }

    await db.insert(auditLogs).values({
      adminUserId: result.adminUser.id,
      actorEmail: email,
      action: 'ADMIN_BOOTSTRAP',
      entityType: 'admin_user',
      entityId: String(result.adminUser.id),
      detailsJson: JSON.stringify({ role: 'super_admin' }),
    });

    res.status(201).json({ adminUser: result.adminUser });
  } catch (err) {
    console.error('Bootstrap admin error:', err);
    res.status(500).json({ error: 'تعذر تفعيل حساب المسؤول.' });
  }
});

// =========================================================================
// PROTECTED ADMIN DASHBOARD API
// =========================================================================
app.get('/api/admin/overview', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [allOrders, branchRows, waRows, prodCountRows, catCountRows, unreadMsgRows] =
      await Promise.all([
        db.select().from(orders).orderBy(desc(orders.createdAt)),
        db.select().from(branches).orderBy(asc(branches.sortOrder)),
        db.select().from(branchWhatsappSettings),
        db.select({ count: sql<number>`count(*)::int` }).from(products),
        db.select({ count: sql<number>`count(*)::int` }).from(categories),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(contactMessages)
          .where(eq(contactMessages.isRead, false)),
      ]);

    const waByBranch = new Map(waRows.map((w) => [w.branchId, w]));
    const branchMap = new Map(branchRows.map((b) => [b.id, b]));

    let totalSalesYer = 0;
    let pendingOrders = 0;
    let preparingOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;

    const branchStatsMap = new Map<
      number,
      { branchId: number; nameAr: string; nameEn: string; ordersCount: number; salesYer: number }
    >();
    for (const b of branchRows) {
      branchStatsMap.set(b.id, {
        branchId: b.id,
        nameAr: b.nameAr,
        nameEn: b.nameEn,
        ordersCount: 0,
        salesYer: 0,
      });
    }

    const dailyMap = new Map<string, { date: string; orders: number; sales: number }>();

    for (const o of allOrders) {
      if (o.status === 'pending') pendingOrders++;
      if (o.status === 'preparing' || o.status === 'confirmed' || o.status === 'ready') {
        preparingOrders++;
      }
      if (o.status === 'completed') completedOrders++;
      if (o.status === 'cancelled') cancelledOrders++;

      if (o.status !== 'cancelled') {
        totalSalesYer += o.totalYer;
      }

      const bs = branchStatsMap.get(o.branchId);
      if (bs) {
        bs.ordersCount++;
        if (o.status !== 'cancelled') bs.salesYer += o.totalYer;
      }

      const dateKey = new Date(o.createdAt).toISOString().slice(0, 10);
      const dayEntry = dailyMap.get(dateKey) ?? { date: dateKey, orders: 0, sales: 0 };
      dayEntry.orders++;
      if (o.status !== 'cancelled') dayEntry.sales += o.totalYer;
      dailyMap.set(dateKey, dayEntry);
    }

    const whatsappAlerts = branchRows
      .filter((b) => {
        const wa = waByBranch.get(b.id);
        return !wa?.isConfigured || !wa?.whatsappNumber || !isValidWhatsAppNumber(wa.whatsappNumber);
      })
      .map((b) => ({
        branchId: b.id,
        nameAr: b.nameAr,
        nameEn: b.nameEn,
        slug: b.slug,
      }));

    const recentOrders = allOrders.slice(0, 8).map((o) => ({
      ...o,
      branchNameAr: branchMap.get(o.branchId)?.nameAr ?? '',
      branchNameEn: branchMap.get(o.branchId)?.nameEn ?? '',
    }));

    const dailyTrend = [...dailyMap.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);

    res.json({
      kpis: {
        totalOrders: allOrders.length,
        pendingOrders,
        preparingOrders,
        completedOrders,
        cancelledOrders,
        totalSalesYer,
        totalProducts: prodCountRows[0]?.count ?? 0,
        totalCategories: catCountRows[0]?.count ?? 0,
        unreadMessages: unreadMsgRows[0]?.count ?? 0,
      },
      branchStats: [...branchStatsMap.values()],
      dailyTrend,
      recentOrders,
      whatsappAlerts,
    });
  } catch (err) {
    console.error('Overview error:', err);
    res.status(500).json({ error: 'تعذر تحميل ملخص لوحة التحكم.' });
  }
});

// Persistent Image Upload
app.post('/api/admin/upload', requireAdmin, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'لم يتم إرفاق ملف صورة.' });
      return;
    }

    const detectedMime = detectImageMime(file.buffer);
    if (!detectedMime || !ALLOWED_MIME.has(detectedMime)) {
      res.status(400).json({
        error: 'نوع الملف غير مدعوم. يُسمح فقط بصور JPEG أو PNG أو WebP أو GIF.',
      });
      return;
    }

    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
    const dataBase64 = file.buffer.toString('base64');

    const [saved] = await db
      .insert(mediaUploads)
      .values({
        filename: safeName,
        mimeType: detectedMime,
        dataBase64,
        sizeBytes: file.size,
        uploadedByEmail: req.adminUser!.email,
      })
      .returning({ id: mediaUploads.id, mimeType: mediaUploads.mimeType, sizeBytes: mediaUploads.sizeBytes });

    await logAudit(req, 'UPLOAD_IMAGE', 'media', saved.id, { filename: safeName, sizeBytes: saved.sizeBytes });

    res.status(201).json({
      id: saved.id,
      url: `/api/media/${saved.id}`,
    });
  } catch (err) {
    console.error('Image upload error:', err);
    res.status(500).json({ error: 'تعذر رفع الصورة.' });
  }
});

// Branches & WhatsApp Management
app.get('/api/admin/branches', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [branchRows, waRows] = await Promise.all([
      db.select().from(branches).orderBy(asc(branches.sortOrder), asc(branches.id)),
      db.select().from(branchWhatsappSettings),
    ]);
    const waByBranch = new Map(waRows.map((w) => [w.branchId, w]));

    const result = branchRows.map((b) => {
      const wa = waByBranch.get(b.id);
      const validNum = wa?.whatsappNumber ? isValidWhatsAppNumber(wa.whatsappNumber) : false;
      const configured = Boolean(wa?.isConfigured && validNum);
      const enabled = Boolean(wa?.isEnabled);
      return {
        ...b,
        whatsappConfigured: configured,
        whatsappEnabled: enabled,
        whatsappReady: configured && enabled && b.isAcceptingOrders,
        whatsappNumberMasked: wa?.whatsappNumber ? maskPhoneNumber(wa.whatsappNumber) : '',
        whatsappLastTestedAt: wa?.lastTestedAt ?? null,
        whatsappUpdatedAt: wa?.updatedAt ?? null,
      };
    });

    res.json({ branches: result });
  } catch (err) {
    console.error('Admin branches error:', err);
    res.status(500).json({ error: 'تعذر جلب بيانات الفروع.' });
  }
});

const updateBranchSchema = z.object({
  nameAr: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  addressAr: z.string().trim().min(2).max(300),
  addressEn: z.string().trim().min(2).max(300),
  phone: z.string().trim().max(40).optional().default(''),
  mapsUrl: z.string().trim().max(500).optional().default(''),
  openingHoursAr: z.string().trim().max(200).optional().default(''),
  openingHoursEn: z.string().trim().max(200).optional().default(''),
  isAcceptingOrders: z.boolean(),
});

app.put('/api/admin/branches/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الفرع غير صالح.' });
    return;
  }
  const parsed = updateBranchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'بيانات الفرع غير صالحة.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.mapsUrl)) {
    res.status(400).json({ error: 'رابط خرائط Google غير صالح.' });
    return;
  }
  try {
    const [updated] = await db
      .update(branches)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(branches.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'الفرع غير موجود.' });
      return;
    }
    await logAudit(req, 'UPDATE_BRANCH', 'branch', id, { nameAr: updated.nameAr });
    res.json({ branch: updated });
  } catch (err) {
    console.error('Update branch error:', err);
    res.status(500).json({ error: 'تعذر تحديث بيانات الفرع.' });
  }
});

const updateWhatsappSchema = z.object({
  whatsappNumber: z.string().trim().max(30),
  isEnabled: z.boolean(),
});

app.put('/api/admin/branches/:id/whatsapp', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الفرع غير صالح.' });
    return;
  }
  const parsed = updateWhatsappSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'صيغة البيانات غير صالحة.' });
    return;
  }

  try {
    const [branch] = await db.select().from(branches).where(eq(branches.id, id)).limit(1);
    if (!branch) {
      res.status(404).json({ error: 'الفرع غير موجود.' });
      return;
    }

    const rawInput = parsed.data.whatsappNumber.trim();
    const [existing] = await db
      .select()
      .from(branchWhatsappSettings)
      .where(eq(branchWhatsappSettings.branchId, id))
      .limit(1);

    let normalized = '';
    let isConfigured = false;

    if (rawInput === '__KEEP__') {
      normalized = existing?.whatsappNumber ?? '';
      isConfigured = Boolean(normalized && isValidWhatsAppNumber(normalized));
    } else if (rawInput === '') {
      normalized = '';
      isConfigured = false;
    } else {
      normalized = normalizeWhatsAppNumber(rawInput);
      if (!isValidWhatsAppNumber(normalized)) {
        res.status(400).json({
          error: 'يرجى إدخال رقم واتساب دولي صحيح بدون رموز زائدة، مثال: 967XXXXXXXXX',
        });
        return;
      }
      isConfigured = true;
    }

    const finalEnabled = isConfigured ? parsed.data.isEnabled : false;

    const [saved] = await db
      .insert(branchWhatsappSettings)
      .values({
        branchId: id,
        whatsappNumber: normalized,
        isConfigured,
        isEnabled: finalEnabled,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: branchWhatsappSettings.branchId,
        set: {
          whatsappNumber: normalized,
          isConfigured,
          isEnabled: finalEnabled,
          updatedAt: new Date(),
        },
      })
      .returning();

    await logAudit(req, 'UPDATE_WHATSAPP_SETTINGS', 'branch_whatsapp', id, {
      branchSlug: branch.slug,
      isConfigured: saved.isConfigured,
      isEnabled: saved.isEnabled,
      maskedNumber: maskPhoneNumber(saved.whatsappNumber),
    });

    res.json({
      whatsapp: {
        branchId: id,
        whatsappConfigured: saved.isConfigured,
        whatsappEnabled: saved.isEnabled,
        whatsappNumberMasked: maskPhoneNumber(saved.whatsappNumber),
        whatsappLastTestedAt: saved.lastTestedAt,
        whatsappUpdatedAt: saved.updatedAt,
      },
    });
  } catch (err) {
    console.error('Update WhatsApp error:', err);
    res.status(500).json({ error: 'تعذر حفظ رقم واتساب الفرع.' });
  }
});

app.post('/api/admin/branches/:id/whatsapp/test', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الفرع غير صالح.' });
    return;
  }
  try {
    const [branch] = await db.select().from(branches).where(eq(branches.id, id)).limit(1);
    const [wa] = await db
      .select()
      .from(branchWhatsappSettings)
      .where(eq(branchWhatsappSettings.branchId, id))
      .limit(1);

    if (!branch || !wa || !wa.isConfigured || !isValidWhatsAppNumber(wa.whatsappNumber)) {
      res.status(400).json({
        error: 'يرجى حفظ رقم واتساب صحيح لهذا الفرع أولاً قبل اختباره.',
      });
      return;
    }

    const testMessage = [
      'رسالة اختبار من لوحة تحكم مطاعم ومطابخ المراسيم.',
      `الفرع: ${branch.nameAr}`,
      `التاريخ: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
      'تأكيد ربط توجيه الطلبات عبر واتساب بنجاح.',
    ].join('\n');

    await db
      .update(branchWhatsappSettings)
      .set({ lastTestedAt: new Date() })
      .where(eq(branchWhatsappSettings.branchId, id));

    await logAudit(req, 'TEST_WHATSAPP', 'branch_whatsapp', id, {
      branchSlug: branch.slug,
      maskedNumber: maskPhoneNumber(wa.whatsappNumber),
    });

    res.json({
      testUrl: buildWhatsAppUrl(wa.whatsappNumber, testMessage),
      maskedNumber: maskPhoneNumber(wa.whatsappNumber),
    });
  } catch (err) {
    console.error('Test WhatsApp error:', err);
    res.status(500).json({ error: 'تعذر تجهيز رابط الاختبار.' });
  }
});

// Categories CRUD
const categorySchema = z.object({
  parentCategoryId: z.number().int().positive().nullable().optional(),
  nameAr: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  descriptionAr: z.string().trim().max(400).optional().default(''),
  descriptionEn: z.string().trim().max(400).optional().default(''),
  imageUrl: z.string().trim().max(500).optional().default(''),
  mealTimes: z.string().trim().max(120).optional().default('breakfast,lunch,dinner'),
  source: z.string().trim().max(60).optional().default('admin'),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

app.get('/api/admin/categories', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.id));
    res.json({ categories: rows });
  } catch (err) {
    console.error('List categories error:', err);
    res.status(500).json({ error: 'تعذر جلب التصنيفات.' });
  }
});

app.post('/api/admin/categories', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'بيانات التصنيف غير صالحة.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'رابط الصورة غير صالح.' });
    return;
  }
  try {
    const slug = generateSlug(parsed.data.nameEn);
    const [created] = await db
      .insert(categories)
      .values({ ...parsed.data, slug })
      .returning();
    await logAudit(req, 'CREATE_CATEGORY', 'category', created.id, { nameAr: created.nameAr });
    res.status(201).json({ category: created });
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ error: 'تعذر إضافة التصنيف.' });
  }
});

app.put('/api/admin/categories/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف التصنيف غير صالح.' });
    return;
  }
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'بيانات التصنيف غير صالحة.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'رابط الصورة غير صالح.' });
    return;
  }
  try {
    const [updated] = await db
      .update(categories)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(categories.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'التصنيف غير موجود.' });
      return;
    }
    await logAudit(req, 'UPDATE_CATEGORY', 'category', id, { nameAr: updated.nameAr });
    res.json({ category: updated });
  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ error: 'تعذر تعديل التصنيف.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف التصنيف غير صالح.' });
    return;
  }
  try {
    const linked = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.categoryId, id))
      .limit(1);
    if (linked.length > 0) {
      res.status(409).json({
        error: 'لا يمكن حذف تصنيف يحتوي على وجبات. يرجى نقل أو حذف الوجبات التابعة له أولاً.',
      });
      return;
    }
    const [deleted] = await db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning();
    if (!deleted) {
      res.status(404).json({ error: 'التصنيف غير موجود.' });
      return;
    }
    await logAudit(req, 'DELETE_CATEGORY', 'category', id, { nameAr: deleted.nameAr });
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ error: 'تعذر حذف التصنيف.' });
  }
});

// Products CRUD
const productSchema = z.object({
  categoryId: z.number().int().positive(),
  nameAr: z.string().trim().min(2).max(160),
  nameEn: z.string().trim().min(2).max(160),
  descriptionAr: z.string().trim().max(1000).optional().default(''),
  descriptionEn: z.string().trim().max(1000).optional().default(''),
  priceYer: z.number().int().min(0).max(50000000),
  suggestedPriceYer: z.number().int().min(0).max(50000000).optional().default(0),
  priceConfirmed: z.boolean().optional().default(false),
  imageUrl: z.string().trim().max(500).optional().default(''),
  mealTimes: z.string().trim().max(120).optional().default('lunch,dinner'),
  availabilityDays: z.string().trim().max(120).optional().default('all'),
  sizesJson: z.string().max(4000).optional().default('[]'),
  addonsJson: z.string().max(4000).optional().default('[]'),
  isAvailable: z.boolean().optional().default(true),
  isVisible: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isNew: z.boolean().optional().default(false),
  isPopular: z.boolean().optional().default(false),
  needsReview: z.boolean().optional().default(false),
  isDraftSample: z.boolean().optional().default(false),
  source: z.string().trim().max(60).optional().default('admin'),
  sourceNote: z.string().trim().max(300).optional().default(''),
  prepTimeMinutes: z.number().int().min(0).max(600).optional().default(20),
  notesAr: z.string().trim().max(300).optional().default(''),
  notesEn: z.string().trim().max(300).optional().default(''),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

app.get('/api/admin/products', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [prodRows, catRows] = await Promise.all([
      db.select().from(products).orderBy(asc(products.sortOrder), asc(products.id)),
      db.select().from(categories),
    ]);
    const catMap = new Map(catRows.map((c) => [c.id, c]));
    res.json({
      products: prodRows.map((p) => ({
        ...p,
        categoryNameAr: catMap.get(p.categoryId)?.nameAr ?? '',
        categoryNameEn: catMap.get(p.categoryId)?.nameEn ?? '',
      })),
    });
  } catch (err) {
    console.error('List products error:', err);
    res.status(500).json({ error: 'تعذر جلب الأصناف.' });
  }
});

app.post('/api/admin/products', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'بيانات الصنف غير صالحة.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'رابط الصورة غير صالح.' });
    return;
  }
  try {
    const slug = generateSlug(parsed.data.nameEn);
    const [created] = await db
      .insert(products)
      .values({ ...parsed.data, slug })
      .returning();

    if (created.imageUrl) {
      await db.insert(productImages).values({
        productId: created.id,
        imageUrl: created.imageUrl,
        altAr: created.nameAr,
        altEn: created.nameEn,
        isPrimary: true,
        sortOrder: 1,
      });
    }

    await logAudit(req, 'CREATE_PRODUCT', 'product', created.id, {
      nameAr: created.nameAr,
      priceYer: created.priceYer,
    });
    res.status(201).json({ product: created });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ error: 'تعذر إضافة الصنف.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الصنف غير صالح.' });
    return;
  }
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'بيانات الصنف غير صالحة.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'رابط الصورة غير صالح.' });
    return;
  }
  try {
    const [updated] = await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'الصنف غير موجود.' });
      return;
    }
    await logAudit(req, 'UPDATE_PRODUCT', 'product', id, {
      nameAr: updated.nameAr,
      priceYer: updated.priceYer,
      isVisible: updated.isVisible,
      isAvailable: updated.isAvailable,
    });
    res.json({ product: updated });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'تعذر تعديل الصنف.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الصنف غير صالح.' });
    return;
  }
  try {
    const [deleted] = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning();
    if (!deleted) {
      res.status(404).json({ error: 'الصنف غير موجود.' });
      return;
    }
    await logAudit(req, 'DELETE_PRODUCT', 'product', id, { nameAr: deleted.nameAr });
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ error: 'تعذر حذف الصنف.' });
  }
});

// Orders Management
app.get('/api/admin/orders', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const [allOrders, branchRows, allItems] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(branches),
      db.select().from(orderItems),
    ]);

    const branchMap = new Map(branchRows.map((b) => [b.id, b]));
    const itemsByOrder = new Map<number, typeof allItems>();
    for (const item of allItems) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    const statusFilter = String(req.query.status || '').trim();
    const branchFilter = parsePositiveInt(String(req.query.branchId || ''));
    const search = String(req.query.search || '').trim().toLowerCase();

    const filtered = allOrders
      .filter((o) => {
        if (statusFilter && statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (branchFilter && o.branchId !== branchFilter) return false;
        if (search) {
          const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .map((o) => ({
        ...o,
        branchNameAr: branchMap.get(o.branchId)?.nameAr ?? '',
        branchNameEn: branchMap.get(o.branchId)?.nameEn ?? '',
        branchSlug: branchMap.get(o.branchId)?.slug ?? '',
        items: itemsByOrder.get(o.id) ?? [],
      }));

    res.json({ orders: filtered });
  } catch (err) {
    console.error('List orders error:', err);
    res.status(500).json({ error: 'تعذر جلب الطلبات.' });
  }
});

const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled']),
});

app.put('/api/admin/orders/:id/status', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الطلب غير صالح.' });
    return;
  }
  const parsed = orderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'حالة الطلب غير صالحة.' });
    return;
  }
  try {
    const [updated] = await db
      .update(orders)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'الطلب غير موجود.' });
      return;
    }
    await logAudit(req, 'UPDATE_ORDER_STATUS', 'order', id, {
      orderNumber: updated.orderNumber,
      status: updated.status,
    });
    res.json({ order: updated });
  } catch (err) {
    console.error('Update order status error:', err);
    res.status(500).json({ error: 'تعذر تحديث حالة الطلب.' });
  }
});

// Offers CRUD
const offerSchema = z.object({
  titleAr: z.string().trim().min(2).max(160),
  titleEn: z.string().trim().min(2).max(160),
  descriptionAr: z.string().trim().max(800).optional().default(''),
  descriptionEn: z.string().trim().max(800).optional().default(''),
  offerPriceYer: z.number().int().min(0).max(50000000),
  originalPriceYer: z.number().int().min(0).max(50000000).optional().default(0),
  imageUrl: z.string().trim().max(500).optional().default(''),
  startsAt: z.string().trim().max(30).optional().default(''),
  endsAt: z.string().trim().max(30).optional().default(''),
  isActive: z.boolean().optional().default(true),
  isDraftSample: z.boolean().optional().default(false),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

app.get('/api/admin/offers', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(offers)
      .orderBy(asc(offers.sortOrder), asc(offers.id));
    res.json({ offers: rows });
  } catch (err) {
    console.error('List offers error:', err);
    res.status(500).json({ error: 'تعذر جلب العروض.' });
  }
});

app.post('/api/admin/offers', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = offerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'بيانات العرض غير صالحة.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'رابط صورة العرض غير صالح.' });
    return;
  }
  try {
    const [created] = await db.insert(offers).values(parsed.data).returning();
    await logAudit(req, 'CREATE_OFFER', 'offer', created.id, { titleAr: created.titleAr });
    res.status(201).json({ offer: created });
  } catch (err) {
    console.error('Create offer error:', err);
    res.status(500).json({ error: 'تعذر إضافة العرض.' });
  }
});

app.put('/api/admin/offers/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف العرض غير صالح.' });
    return;
  }
  const parsed = offerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'بيانات العرض غير صالحة.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'رابط صورة العرض غير صالح.' });
    return;
  }
  try {
    const [updated] = await db
      .update(offers)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(offers.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'العرض غير موجود.' });
      return;
    }
    await logAudit(req, 'UPDATE_OFFER', 'offer', id, { titleAr: updated.titleAr });
    res.json({ offer: updated });
  } catch (err) {
    console.error('Update offer error:', err);
    res.status(500).json({ error: 'تعذر تعديل العرض.' });
  }
});

app.delete('/api/admin/offers/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف العرض غير صالح.' });
    return;
  }
  try {
    await db.delete(offers).where(eq(offers.id, id));
    await logAudit(req, 'DELETE_OFFER', 'offer', id);
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete offer error:', err);
    res.status(500).json({ error: 'تعذر حذف العرض.' });
  }
});

// Website Settings
const ALLOWED_SETTINGS_KEYS = new Set([
  'hero_title_ar',
  'hero_title_en',
  'hero_subtitle_ar',
  'hero_subtitle_en',
  'hero_image_url',
  'about_title_ar',
  'about_title_en',
  'about_story_ar',
  'about_story_en',
  'contact_email',
  'contact_phone',
  'currency_ar',
  'currency_en',
  'delivery_fee_yer',
  'ordering_enabled',
  'menu_approved',
  'show_unpriced_items',
  'seo_title_ar',
  'seo_title_en',
  'seo_description_ar',
  'seo_description_en',
  'gallery_json',
]);

app.get('/api/admin/settings', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const map = await getSettingsMap();
    res.json({ settings: map });
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ error: 'تعذر جلب الإعدادات.' });
  }
});

app.put('/api/admin/settings', requireAdmin, async (req: AuthRequest, res: Response) => {
  const body = req.body?.settings;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'بيانات الإعدادات غير صالحة.' });
    return;
  }
  try {
    const updatedKeys: string[] = [];
    for (const [k, v] of Object.entries(body)) {
      if (!ALLOWED_SETTINGS_KEYS.has(k) || typeof v !== 'string') continue;
      if (k === 'hero_image_url' && !isSafeHttpUrl(v)) continue;
      if (k === 'delivery_fee_yer') {
        const parsedFee = Math.max(0, parseInt(v, 10) || 0);
        await db
          .insert(websiteSettings)
          .values({ key: k, valueText: String(parsedFee), updatedAt: new Date() })
          .onConflictDoUpdate({
            target: websiteSettings.key,
            set: { valueText: String(parsedFee), updatedAt: new Date() },
          });
      } else {
        await db
          .insert(websiteSettings)
          .values({ key: k, valueText: v, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: websiteSettings.key,
            set: { valueText: v, updatedAt: new Date() },
          });
      }
      updatedKeys.push(k);
    }

    await logAudit(req, 'UPDATE_SETTINGS', 'website_settings', 'global', {
      keys: updatedKeys,
    });

    const map = await getSettingsMap();
    res.json({ settings: map });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ error: 'تعذر حفظ الإعدادات.' });
  }
});

// Contact Messages
app.get('/api/admin/messages', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(contactMessages)
      .orderBy(desc(contactMessages.createdAt));
    res.json({ messages: rows });
  } catch (err) {
    console.error('List messages error:', err);
    res.status(500).json({ error: 'تعذر جلب الرسائل.' });
  }
});

app.put('/api/admin/messages/:id/read', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف الرسالة غير صالح.' });
    return;
  }
  try {
    await db
      .update(contactMessages)
      .set({ isRead: true })
      .where(eq(contactMessages.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Mark message read error:', err);
    res.status(500).json({ error: 'تعذر تحديث الرسالة.' });
  }
});

// Admin Users Management
app.get('/api/admin/users', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select({
        id: adminUsers.id,
        uid: adminUsers.uid,
        email: adminUsers.email,
        displayName: adminUsers.displayName,
        role: adminUsers.role,
        isActive: adminUsers.isActive,
        createdAt: adminUsers.createdAt,
        lastLoginAt: adminUsers.lastLoginAt,
      })
      .from(adminUsers)
      .orderBy(asc(adminUsers.id));
    res.json({ users: rows });
  } catch (err) {
    console.error('List admin users error:', err);
    res.status(500).json({ error: 'تعذر جلب قائمة المسؤولين.' });
  }
});

const inviteAdminSchema = z.object({
  email: z.string().trim().email().max(180),
  displayName: z.string().trim().max(120).optional().default(''),
  role: z.enum(['super_admin', 'manager', 'orders_staff']),
});

app.post('/api/admin/users', requireAdmin, async (req: AuthRequest, res: Response) => {
  if (req.adminUser?.role !== 'super_admin') {
    res.status(403).json({ error: 'فقط المدير الرئيسي يمكنه إضافة مسؤولين جدد.' });
    return;
  }
  const parsed = inviteAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'البريد الإلكتروني أو الصلاحية غير صالحة.' });
    return;
  }
  try {
    const email = parsed.data.email.toLowerCase();
    const pendingUid = `pending:${crypto.randomBytes(8).toString('hex')}`;
    const [created] = await db
      .insert(adminUsers)
      .values({
        uid: pendingUid,
        email,
        displayName: parsed.data.displayName || email,
        role: parsed.data.role,
        isActive: true,
      })
      .returning();

    await logAudit(req, 'INVITE_ADMIN', 'admin_user', created.id, {
      email,
      role: created.role,
    });
    res.status(201).json({ user: created });
  } catch (err) {
    console.error('Invite admin error:', err);
    res.status(409).json({ error: 'هذا البريد الإلكتروني مضاف مسبقًا.' });
  }
});

app.put('/api/admin/users/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  if (req.adminUser?.role !== 'super_admin') {
    res.status(403).json({ error: 'فقط المدير الرئيسي يمكنه تعديل الصلاحيات.' });
    return;
  }
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'معرف غير صالح.' });
    return;
  }
  const schema = z.object({
    role: z.enum(['super_admin', 'manager', 'orders_staff']),
    isActive: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'بيانات غير صالحة.' });
    return;
  }
  if (id === req.adminUser.id && !parsed.data.isActive) {
    res.status(400).json({ error: 'لا يمكنك تعطيل حسابك الحالي.' });
    return;
  }
  try {
    const [updated] = await db
      .update(adminUsers)
      .set(parsed.data)
      .where(eq(adminUsers.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'المسؤول غير موجود.' });
      return;
    }
    await logAudit(req, 'UPDATE_ADMIN_USER', 'admin_user', id, parsed.data);
    res.json({ user: updated });
  } catch (err) {
    console.error('Update admin user error:', err);
    res.status(500).json({ error: 'تعذر تحديث صلاحيات المسؤول.' });
  }
});

app.get('/api/admin/audit-logs', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(120);
    res.json({ logs: rows });
  } catch (err) {
    console.error('List audit logs error:', err);
    res.status(500).json({ error: 'تعذر جلب سجل العمليات.' });
  }
});

// Register expanded Menu Studio, Customers, Backup & AI Control Agent routes
registerExpansionRoutes(app);

// Error handler for multer file size limits
app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
  if (err && err.message && err.message.includes('File too large')) {
    res.status(400).json({ error: 'حجم الصورة كبير جدًا. الحد الأقصى هو 3 ميجابايت.' });
    return;
  }
  next(err);
});

// Catch unknown /api routes with JSON 404
app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// =========================================================================
// VITE DEV MIDDLEWARE / STATIC DIST SERVING
// =========================================================================
async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Al Marasim server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
