import type { Express, Response } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import { z } from 'zod';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  auditLogs,
  branches,
  categories,
  customers,
  offers,
  orders,
  products,
  websiteSettings,
} from '../db/schema.ts';
import { requireAdmin, type AuthRequest } from '../middleware/auth.ts';
import { getGeminiClient } from '../lib/gemini.ts';

const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
});

function escapeCsvCell(val: unknown): string {
  let s = String(val ?? '');
  // Mitigate CSV formula injection in Excel
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (s.includes('"') || s.includes(',') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function makeSlug(raw: string): string {
  const base = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return `${base || 'item'}-${crypto.randomBytes(2).toString('hex')}`;
}

async function recordAudit(
  req: AuthRequest,
  action: string,
  entityType: string,
  entityId: string | number,
  details: Record<string, unknown> = {},
) {
  try {
    await db.insert(auditLogs).values({
      adminUserId: req.adminUser?.id ?? null,
      actorEmail: req.adminUser?.email ?? 'system',
      action,
      entityType,
      entityId: String(entityId),
      detailsJson: JSON.stringify(details),
    });
  } catch (err) {
    console.error('Audit log error:', err);
  }
}

export function registerExpansionRoutes(app: Express) {
  // =========================================================================
  // CUSTOMERS DIRECTORY
  // =========================================================================
  app.get('/api/admin/customers', requireAdmin, async (_req: AuthRequest, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(customers)
        .orderBy(desc(customers.totalOrders), desc(customers.updatedAt));
      res.json({ customers: rows });
    } catch (err) {
      console.error('Customers fetch error:', err);
      res.status(500).json({ error: 'تعذر جلب قائمة العملاء.' });
    }
  });

  // =========================================================================
  // MENU STUDIO: BULK PRICE APPROVAL
  // =========================================================================
  const bulkPriceSchema = z.object({
    updates: z
      .array(
        z.object({
          id: z.number().int().positive(),
          priceYer: z.number().int().min(0).max(50000000),
          suggestedPriceYer: z.number().int().min(0).max(50000000).optional(),
          priceConfirmed: z.boolean(),
          isVisible: z.boolean().optional(),
          needsReview: z.boolean().optional(),
        }),
      )
      .min(1)
      .max(100),
  });

  app.post('/api/admin/products/bulk-price', requireAdmin, async (req: AuthRequest, res: Response) => {
    const parsed = bulkPriceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'بيانات تحديث الأسعار غير صالحة.' });
      return;
    }
    try {
      for (const u of parsed.data.updates) {
        const setData: Record<string, unknown> = {
          priceYer: u.priceYer,
          priceConfirmed: u.priceYer > 0 ? u.priceConfirmed : false,
          updatedAt: new Date(),
        };
        if (typeof u.suggestedPriceYer === 'number') {
          setData.suggestedPriceYer = Math.max(0, Math.round(u.suggestedPriceYer));
        }
        if (typeof u.isVisible === 'boolean') setData.isVisible = u.isVisible;
        if (typeof u.needsReview === 'boolean') setData.needsReview = u.needsReview;
        await db.update(products).set(setData).where(eq(products.id, u.id));
      }
      await recordAudit(req, 'BULK_PRICE_UPDATE', 'product', 'batch', {
        count: parsed.data.updates.length,
      });
      res.json({ ok: true, count: parsed.data.updates.length });
    } catch (err) {
      console.error('Bulk price update error:', err);
      res.status(500).json({ error: 'تعذر حفظ تحديثات الأسعار.' });
    }
  });

  // =========================================================================
  // MENU STUDIO: EXPORT TO EXCEL-COMPATIBLE CSV (UTF-8 BOM)
  // =========================================================================
  app.get('/api/admin/menu/export', requireAdmin, async (_req: AuthRequest, res: Response) => {
    try {
      const [cats, prods] = await Promise.all([
        db.select().from(categories),
        db.select().from(products).orderBy(asc(products.sortOrder), asc(products.id)),
      ]);
      const catMap = new Map(cats.map((c) => [c.id, c]));

      const headers = [
        'id',
        'nameAr',
        'nameEn',
        'categoryAr',
        'categoryEn',
        'priceYer',
        'suggestedPriceYer',
        'priceConfirmed',
        'mealTimes',
        'isAvailable',
        'isVisible',
        'needsReview',
        'source',
        'sourceNote',
        'descriptionAr',
      ];

      const lines = [
        headers.join(','),
        ...prods.map((p) => {
          const c = catMap.get(p.categoryId);
          return [
            p.id,
            p.nameAr,
            p.nameEn,
            c?.nameAr ?? '',
            c?.nameEn ?? '',
            p.priceYer,
            p.suggestedPriceYer,
            p.priceConfirmed,
            p.mealTimes,
            p.isAvailable,
            p.isVisible,
            p.needsReview,
            p.source,
            p.sourceNote,
            p.descriptionAr,
          ]
            .map(escapeCsvCell)
            .join(',');
        }),
      ];

      await recordAudit(_req, 'EXPORT_MENU_CSV', 'product', 'all', { rows: prods.length });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="al-marasim-menu.csv"');
      res.send('\uFEFF' + lines.join('\n'));
    } catch (err) {
      console.error('Menu export error:', err);
      res.status(500).json({ error: 'تعذر تصدير قائمة الطعام.' });
    }
  });

  // =========================================================================
  // MENU STUDIO: IMPORT CSV
  // =========================================================================
  app.post('/api/admin/menu/import', requireAdmin, uploadMemory.single('file'), async (req: AuthRequest, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'يرجى إرفاق ملف CSV.' });
        return;
      }
      const rawText = file.buffer.toString('utf8').replace(/^\uFEFF/, '');
      const rawLines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (rawLines.length < 2) {
        res.status(400).json({ error: 'الملف فارغ أو لا يحتوي على صفوف بيانات.' });
        return;
      }
      const headers = parseCsvLine(rawLines[0]).map((h) => h.toLowerCase());
      const idxOf = (names: string[]) =>
        headers.findIndex((h) => names.some((n) => h === n.toLowerCase()));

      const nameArIdx = idxOf(['namear', 'name_ar', 'الاسم']);
      const nameEnIdx = idxOf(['nameen', 'name_en', 'english']);
      const catArIdx = idxOf(['categoryar', 'category_ar', 'القسم']);
      const priceIdx = idxOf(['priceyer', 'price_yer', 'price', 'السعر']);
      const mealIdx = idxOf(['mealtimes', 'meal_times']);
      const descArIdx = idxOf(['descriptionar', 'description_ar', 'الوصف']);

      if (nameArIdx === -1) {
        res.status(400).json({ error: 'يجب أن يحتوي الملف على عمود nameAr أو الاسم.' });
        return;
      }

      const allCats = await db.select().from(categories);
      let importedCount = 0;

      for (const line of rawLines.slice(1, 201)) {
        const cols = parseCsvLine(line);
        const nameAr = (cols[nameArIdx] ?? '').trim();
        if (!nameAr) continue;
        const nameEn = (nameEnIdx >= 0 ? cols[nameEnIdx] : nameAr) || nameAr;
        const catName = catArIdx >= 0 ? (cols[catArIdx] ?? '').trim() : '';
        const priceNum = priceIdx >= 0 ? Math.max(0, parseInt(cols[priceIdx] || '0', 10) || 0) : 0;
        const mealTimes = (mealIdx >= 0 ? cols[mealIdx] : '') || 'lunch,dinner';
        const descAr = descArIdx >= 0 ? cols[descArIdx] || '' : '';

        let matchedCat = allCats.find(
          (c) => c.nameAr === catName || c.nameEn.toLowerCase() === catName.toLowerCase(),
        );
        if (!matchedCat) {
          if (catName) {
            const [createdCat] = await db
              .insert(categories)
              .values({
                slug: makeSlug(catName),
                nameAr: catName,
                nameEn: catName,
                source: 'admin',
                isActive: true,
              })
              .returning();
            allCats.push(createdCat);
            matchedCat = createdCat;
          } else {
            matchedCat = allCats[0];
          }
        }
        if (!matchedCat) continue;

        await db.insert(products).values({
          categoryId: matchedCat.id,
          slug: makeSlug(nameEn),
          nameAr,
          nameEn,
          descriptionAr: descAr,
          priceYer: priceNum,
          priceConfirmed: priceNum > 0,
          mealTimes,
          source: 'admin',
          sourceNote: 'استيراد من ملف CSV',
          isAvailable: true,
          isVisible: true,
          needsReview: priceNum === 0,
        });
        importedCount++;
      }

      await recordAudit(req, 'IMPORT_MENU_CSV', 'product', 'batch', { importedCount });
      res.json({ ok: true, importedCount });
    } catch (err) {
      console.error('Menu CSV import error:', err);
      res.status(500).json({ error: 'تعذر استيراد الملف.' });
    }
  });

  // =========================================================================
  // DATABASE BACKUP (JSON SNAPSHOT — EXCLUDES SECRETS & RAW BASE64)
  // =========================================================================
  app.get('/api/admin/backup', requireAdmin, async (req: AuthRequest, res: Response) => {
    try {
      const [branchRows, catRows, prodRows, offerRows, orderRows, custRows, settingRows] =
        await Promise.all([
          db.select().from(branches),
          db.select().from(categories),
          db.select().from(products),
          db.select().from(offers),
          db.select().from(orders),
          db.select().from(customers),
          db.select().from(websiteSettings),
        ]);

      await recordAudit(req, 'DOWNLOAD_BACKUP', 'database', 'snapshot', {
        products: prodRows.length,
        orders: orderRows.length,
      });

      const snapshot = {
        exportedAt: new Date().toISOString(),
        exportedBy: req.adminUser?.email,
        branches: branchRows,
        categories: catRows,
        products: prodRows,
        offers: offerRows,
        orders: orderRows,
        customers: custRows,
        settings: settingRows,
      };

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="al-marasim-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      );
      res.send(JSON.stringify(snapshot, null, 2));
    } catch (err) {
      console.error('Backup error:', err);
      res.status(500).json({ error: 'تعذر إنشاء النسخة الاحتياطية.' });
    }
  });

  // =========================================================================
  // AI CONTROL AGENT & CONTENT ASSISTANT (SERVER-SIDE @google/genai)
  // =========================================================================
  app.post('/api/admin/ai/chat', requireAdmin, async (req: AuthRequest, res: Response) => {
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt || prompt.length > 1500) {
      res.status(400).json({ error: 'يرجى كتابة طلب واضح (بحد أقصى 1500 حرف).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'مفتاح Gemini API غير مهيأ على الخادم حاليًا. يرجى ضبطه من إعدادات البيئة (Settings > Secrets).',
      });
      return;
    }

    try {
      const [cats, prods] = await Promise.all([
        db.select({ id: categories.id, nameAr: categories.nameAr, nameEn: categories.nameEn, isActive: categories.isActive }).from(categories),
        db.select({ id: products.id, nameAr: products.nameAr, nameEn: products.nameEn, priceYer: products.priceYer, categoryId: products.categoryId, source: products.source }).from(products),
      ]);

      const contextSummary = JSON.stringify({
        categories: cats,
        productsCount: prods.length,
        productsSample: prods.slice(0, 120),
      });

      const systemInstruction = `أنت الوكيل الذكي ومساعد إدارة المحتوى داخل لوحة تحكم "مطاعم ومطابخ المراسيم" في عدن.
مهمتك مساعدة الأدمن في:
1. اقتراح أوصاف احترافية فاخرة للأطباق بالعربية والإنجليزية.
2. كشف الأصناف المتكررة أو التي تحتاج مراجعة/تسعير.
3. اقتراح تصنيفات وأوقات تقديم مناسبة.
4. اقتراح تعديلات مصرح بها على قاعدة البيانات على شكل proposedActions.
قواعد أمان صارمة:
- لا تقترح اختراع أسعار رسمية إن لم يحددها الأدمن صراحةً في رسالته.
- جميع التعديلات المقترحة تُرسل داخل proposedActions ولا تُنفذ إلا بعد موافقة الأدمن الصريحة.
- لا تدّعِ تعديل ملفات الكود أو GitHub.
أرجع JSON فقط مطابقًا للـ schema.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: `حالة المنيو الحالية:\n${contextSummary}\n\nطلب الأدمن:\n${prompt}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              replyAr: { type: 'string' },
              proposedActions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    type: {
                      type: 'string',
                      enum: [
                        'update_product_price',
                        'update_product_description',
                        'create_product',
                        'create_category',
                        'update_setting',
                      ],
                    },
                    summaryAr: { type: 'string' },
                    payloadJson: { type: 'string' },
                  },
                  required: ['type', 'summaryAr', 'payloadJson'],
                },
              },
            },
            required: ['replyAr', 'proposedActions'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson);

      const proposedActions = Array.isArray(parsed.proposedActions)
        ? parsed.proposedActions.map((a: { type: string; summaryAr: string; payloadJson: string }) => {
            let payload: Record<string, unknown> = {};
            try {
              payload = JSON.parse(a.payloadJson || '{}');
            } catch {
              payload = {};
            }
            return {
              id: crypto.randomBytes(4).toString('hex'),
              type: a.type,
              summaryAr: a.summaryAr,
              summaryEn: a.summaryAr,
              payload,
            };
          })
        : [];

      res.json({
        replyAr: parsed.replyAr || 'تم تحليل طلبك.',
        proposedActions,
      });
    } catch (err) {
      console.error('AI chat error:', err);
      res.status(500).json({ error: 'تعذر التواصل مع المساعد الذكي حاليًا.' });
    }
  });

  // Execute ONLY after explicit admin confirmation
  const executeSchema = z.object({
    type: z.enum([
      'update_product_price',
      'update_product_description',
      'create_product',
      'create_category',
      'update_setting',
    ]),
    payload: z.record(z.string(), z.unknown()),
  });

  app.post('/api/admin/ai/execute', requireAdmin, async (req: AuthRequest, res: Response) => {
    const parsed = executeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'بيانات الإجراء غير صالحة.' });
      return;
    }

    const { type, payload } = parsed.data;
    try {
      if (type === 'update_product_price') {
        const id = Number(payload.productId);
        const priceYer = Math.max(0, Math.round(Number(payload.priceYer)));
        if (!Number.isSafeInteger(id) || id <= 0) {
          res.status(400).json({ error: 'معرف الصنف غير صالح.' });
          return;
        }
        await db
          .update(products)
          .set({ priceYer, priceConfirmed: priceYer > 0, updatedAt: new Date() })
          .where(eq(products.id, id));
        await recordAudit(req, 'AI_UPDATE_PRICE', 'product', id, { priceYer });
      } else if (type === 'update_product_description') {
        const id = Number(payload.productId);
        if (!Number.isSafeInteger(id) || id <= 0) {
          res.status(400).json({ error: 'معرف الصنف غير صالح.' });
          return;
        }
        await db
          .update(products)
          .set({
            descriptionAr: String(payload.descriptionAr || '').slice(0, 1000),
            descriptionEn: String(payload.descriptionEn || '').slice(0, 1000),
            updatedAt: new Date(),
          })
          .where(eq(products.id, id));
        await recordAudit(req, 'AI_UPDATE_DESCRIPTION', 'product', id);
      } else if (type === 'create_category') {
        const nameAr = String(payload.nameAr || '').trim();
        const nameEn = String(payload.nameEn || nameAr).trim();
        if (!nameAr) {
          res.status(400).json({ error: 'اسم التصنيف مطلوب.' });
          return;
        }
        await db.insert(categories).values({
          slug: makeSlug(nameEn),
          nameAr,
          nameEn,
          descriptionAr: String(payload.descriptionAr || ''),
          descriptionEn: String(payload.descriptionEn || ''),
          mealTimes: String(payload.mealTimes || 'breakfast,lunch,dinner'),
          source: 'admin',
          isActive: true,
        });
        await recordAudit(req, 'AI_CREATE_CATEGORY', 'category', nameAr);
      } else if (type === 'create_product') {
        const nameAr = String(payload.nameAr || '').trim();
        const nameEn = String(payload.nameEn || nameAr).trim();
        const catId = Number(payload.categoryId);
        const priceYer = Math.max(0, Math.round(Number(payload.priceYer) || 0));
        if (!nameAr || !Number.isSafeInteger(catId) || catId <= 0) {
          res.status(400).json({ error: 'بيانات الصنف الجديد غير مكتملة.' });
          return;
        }
        await db.insert(products).values({
          categoryId: catId,
          slug: makeSlug(nameEn),
          nameAr,
          nameEn,
          descriptionAr: String(payload.descriptionAr || ''),
          descriptionEn: String(payload.descriptionEn || ''),
          priceYer,
          priceConfirmed: priceYer > 0,
          mealTimes: String(payload.mealTimes || 'lunch,dinner'),
          source: 'admin',
          isAvailable: true,
          isVisible: true,
        });
        await recordAudit(req, 'AI_CREATE_PRODUCT', 'product', nameAr, { priceYer });
      } else if (type === 'update_setting') {
        const key = String(payload.key || '');
        const allowed = new Set([
          'hero_title_ar',
          'hero_title_en',
          'hero_subtitle_ar',
          'hero_subtitle_en',
          'about_story_ar',
          'about_story_en',
          'seo_title_ar',
          'seo_title_en',
          'seo_description_ar',
          'seo_description_en',
        ]);
        if (!allowed.has(key)) {
          res.status(400).json({ error: 'هذا الإعداد غير مسموح بتعديله عبر الوكيل.' });
          return;
        }
        const valueText = String(payload.value || '').slice(0, 1000);
        await db
          .insert(websiteSettings)
          .values({ key, valueText, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: websiteSettings.key,
            set: { valueText, updatedAt: new Date() },
          });
        await recordAudit(req, 'AI_UPDATE_SETTING', 'website_settings', key);
      }

      res.json({ ok: true });
    } catch (err) {
      console.error('AI execute error:', err);
      res.status(500).json({ error: 'تعذر تنفيذ الإجراء المطلوب.' });
    }
  });

  // Multimodal Menu Photo Analyzer
  app.post('/api/admin/ai/analyze-image', requireAdmin, uploadMemory.single('image'), async (req: AuthRequest, res: Response) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'يرجى إرفاق صورة قائمة الطعام.' });
      return;
    }
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'مفتاح Gemini API غير مهيأ على الخادم حاليًا.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: file.mimetype || 'image/jpeg',
            data: file.buffer.toString('base64'),
          },
          {
            type: 'text',
            text: 'حلل صورة قائمة الطعام هذه واستخرج جميع الأصناف الظاهرة بوضوح. لا تخترع أي سعر غير ظاهر (اجعل priceYer يساوي 0 إذا لم يظهر السعر). ضع علامة needsReview: true لأي صنف غير واضح أو مغطى جزئيًا. أرجع JSON فقط.',
          },
        ],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                nameAr: { type: 'string' },
                nameEn: { type: 'string' },
                suggestedCategoryAr: { type: 'string' },
                mealTimes: { type: 'string' },
                priceYer: { type: 'integer' },
                needsReview: { type: 'boolean' },
              },
              required: ['nameAr', 'nameEn', 'suggestedCategoryAr', 'mealTimes', 'priceYer', 'needsReview'],
            },
          },
        },
      });

      const items = JSON.parse(interaction.output_text?.trim() || '[]');
      res.json({ items });
    } catch (err) {
      console.error('AI analyze image error:', err);
      res.status(500).json({ error: 'تعذر تحليل الصورة بالذكاء الاصطناعي.' });
    }
  });
}
