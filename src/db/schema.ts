import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('manager'), // 'super_admin' | 'manager' | 'orders_staff'
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastLoginAt: timestamp('last_login_at').defaultNow(),
});

export const branches = pgTable('branches', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(), // 'khormaksar' | 'mansoura'
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  addressAr: text('address_ar').notNull(),
  addressEn: text('address_en').notNull(),
  phone: text('phone').notNull().default(''),
  mapsUrl: text('maps_url').notNull().default(''),
  openingHoursAr: text('opening_hours_ar').notNull().default(''),
  openingHoursEn: text('opening_hours_en').notNull().default(''),
  isAcceptingOrders: boolean('is_accepting_orders').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const branchWhatsappSettings = pgTable('branch_whatsapp_settings', {
  id: serial('id').primaryKey(),
  branchId: integer('branch_id')
    .references(() => branches.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  whatsappNumber: text('whatsapp_number').notNull().default(''),
  isEnabled: boolean('is_enabled').notNull().default(false),
  isConfigured: boolean('is_configured').notNull().default(false),
  lastTestedAt: timestamp('last_tested_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  parentCategoryId: integer('parent_category_id'),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull(),
  descriptionAr: text('description_ar').notNull().default(''),
  descriptionEn: text('description_en').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  mealTimes: text('meal_times').notNull().default('breakfast,lunch,dinner'),
  source: text('source').notNull().default('suggested'), // 'user_menu_photo' | 'web_research' | 'suggested' | 'admin'
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    slug: text('slug').notNull().unique(),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull(),
    descriptionAr: text('description_ar').notNull().default(''),
    descriptionEn: text('description_en').notNull().default(''),
    priceYer: integer('price_yer').notNull().default(0),
    suggestedPriceYer: integer('suggested_price_yer').notNull().default(0),
    priceConfirmed: boolean('price_confirmed').notNull().default(false),
    imageUrl: text('image_url').notNull().default(''),
    mealTimes: text('meal_times').notNull().default('lunch,dinner'), // comma-separated: breakfast,lunch,dinner
    availabilityDays: text('availability_days').notNull().default('all'),
    sizesJson: text('sizes_json').notNull().default('[]'),
    addonsJson: text('addons_json').notNull().default('[]'),
    isAvailable: boolean('is_available').notNull().default(true),
    isVisible: boolean('is_visible').notNull().default(true),
    isFeatured: boolean('is_featured').notNull().default(false),
    isNew: boolean('is_new').notNull().default(false),
    isPopular: boolean('is_popular').notNull().default(false),
    needsReview: boolean('needs_review').notNull().default(false),
    isDraftSample: boolean('is_draft_sample').notNull().default(false),
    source: text('source').notNull().default('admin'), // 'user_menu_photo' | 'web_research' | 'sample' | 'admin'
    sourceNote: text('source_note').notNull().default(''),
    prepTimeMinutes: integer('prep_time_minutes').notNull().default(20),
    notesAr: text('notes_ar').notNull().default(''),
    notesEn: text('notes_en').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    categoryIdx: index('products_category_idx').on(table.categoryId),
    visibleIdx: index('products_visible_idx').on(table.isVisible, table.isAvailable),
    sourceIdx: index('products_source_idx').on(table.source),
  }),
);

export const productImages = pgTable('product_images', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  imageUrl: text('image_url').notNull(),
  altAr: text('alt_ar').notNull().default(''),
  altEn: text('alt_en').notNull().default(''),
  isPrimary: boolean('is_primary').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull().unique(),
  defaultAddress: text('default_address').notNull().default(''),
  totalOrders: integer('total_orders').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    branchId: integer('branch_id')
      .references(() => branches.id, { onDelete: 'restrict' })
      .notNull(),
    customerId: integer('customer_id')
      .references(() => customers.id, { onDelete: 'set null' }),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    fulfillmentType: text('fulfillment_type').notNull(), // 'delivery' | 'pickup'
    deliveryAddress: text('delivery_address').notNull().default(''),
    customerNotes: text('customer_notes').notNull().default(''),
    subtotalYer: integer('subtotal_yer').notNull(),
    deliveryFeeYer: integer('delivery_fee_yer').notNull().default(0),
    totalYer: integer('total_yer').notNull(),
    status: text('status').notNull().default('pending'),
    whatsappSentAttempt: boolean('whatsapp_sent_attempt').notNull().default(false),
    whatsappTargetMasked: text('whatsapp_target_masked').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    branchIdx: index('orders_branch_idx').on(table.branchId),
    statusIdx: index('orders_status_idx').on(table.status),
    createdIdx: index('orders_created_idx').on(table.createdAt),
  }),
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'set null' }),
    productNameArSnapshot: text('product_name_ar_snapshot').notNull(),
    productNameEnSnapshot: text('product_name_en_snapshot').notNull(),
    unitPriceYerSnapshot: integer('unit_price_yer_snapshot').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalYer: integer('line_total_yer').notNull(),
    itemNotes: text('item_notes').notNull().default(''),
  },
  (table) => ({
    orderIdx: index('order_items_order_idx').on(table.orderId),
  }),
);

export const offers = pgTable('offers', {
  id: serial('id').primaryKey(),
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull(),
  descriptionAr: text('description_ar').notNull().default(''),
  descriptionEn: text('description_en').notNull().default(''),
  offerPriceYer: integer('offer_price_yer').notNull(),
  originalPriceYer: integer('original_price_yer').notNull().default(0),
  imageUrl: text('image_url').notNull().default(''),
  startsAt: text('starts_at').notNull().default(''),
  endsAt: text('ends_at').notNull().default(''),
  isActive: boolean('is_active').notNull().default(true),
  isDraftSample: boolean('is_draft_sample').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  valueText: text('value_text').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  branchSlug: text('branch_slug').notNull().default(''),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    adminUserId: integer('admin_user_id')
      .references(() => adminUsers.id, { onDelete: 'set null' }),
    actorEmail: text('actor_email').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull().default(''),
    detailsJson: text('details_json').notNull().default('{}'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    createdIdx: index('audit_logs_created_idx').on(table.createdAt),
  }),
);

export const mediaUploads = pgTable('media_uploads', {
  id: serial('id').primaryKey(),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  dataBase64: text('data_base64').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  uploadedByEmail: text('uploaded_by_email').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const branchesRelations = relations(branches, ({ one, many }) => ({
  whatsappSetting: one(branchWhatsappSettings, {
    fields: [branches.id],
    references: [branchWhatsappSettings.branchId],
  }),
  orders: many(orders),
}));

export const branchWhatsappSettingsRelations = relations(
  branchWhatsappSettings,
  ({ one }) => ({
    branch: one(branches, {
      fields: [branchWhatsappSettings.branchId],
      references: [branches.id],
    }),
  }),
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  images: many(productImages),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  branch: one(branches, {
    fields: [orders.branchId],
    references: [branches.id],
  }),
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));
