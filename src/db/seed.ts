import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  branches,
  branchWhatsappSettings,
  categories,
  offers,
  productImages,
  products,
  websiteSettings,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;
let seedCompleted = false;

export const INITIAL_IMAGES = {
  hero: '/src/assets/images/hero_yemeni_feast_1798320384362.jpg',
  mandi: '/src/assets/images/dish_lamb_mandi_1798320384619.jpg',
  madhbi: '/src/assets/images/dish_chicken_madhbi_1798320385745.jpg',
  fahsa: '/src/assets/images/dish_fahsa_salta_1798320384841.jpg',
  grill: '/src/assets/images/dish_mixed_grill_1798320385591.jpg',
  masoub: '/src/assets/images/dish_masoub_dessert_1798320385368.jpg',
  printedMenuPhoto: '/assets/aistudio/IMG-20261227-WA0001_022c2281.jpg',
};

const DEFAULT_GALLERY = [
  {
    url: INITIAL_IMAGES.hero,
    captionAr: 'ولائم المراسيم الملكية — صورة توضيحية',
    captionEn: 'Al Marasim Royal Feasts — Illustrative Photo',
  },
  {
    url: INITIAL_IMAGES.printedMenuPhoto,
    captionAr: 'المنيو المطبوع الأصلي لمطاعم المراسيم (فطور، غداء، بيتزا، حلويات)',
    captionEn: 'Original Al Marasim Printed Menu (Breakfast, Lunch, Pizza, Desserts)',
  },
  {
    url: INITIAL_IMAGES.mandi,
    captionAr: 'مندي اللحم بالزعفران — صورة توضيحية',
    captionEn: 'Saffron Lamb Mandi — Illustrative Photo',
  },
  {
    url: INITIAL_IMAGES.madhbi,
    captionAr: 'مظبي الدجاج المشوي على الفحم — صورة توضيحية',
    captionEn: 'Charcoal-Grilled Chicken Madhbi — Illustrative Photo',
  },
  {
    url: INITIAL_IMAGES.fahsa,
    captionAr: 'الفحسة الحجرية الساخنة مع الملوج — صورة توضيحية',
    captionEn: 'Stone-Pot Fahsa with Malawah — Illustrative Photo',
  },
  {
    url: INITIAL_IMAGES.grill,
    captionAr: 'تشكيلة المشاوي على الفحم — صورة توضيحية',
    captionEn: 'Charcoal Mixed Grill Platter — Illustrative Photo',
  },
  {
    url: INITIAL_IMAGES.masoub,
    captionAr: 'المعصوب الملكي بالقشطة والعسل — صورة توضيحية',
    captionEn: 'Royal Masoub with Cream & Honey — Illustrative Photo',
  },
];

const DEFAULT_SETTINGS: Record<string, string> = {
  hero_title_ar: 'يحبها قلبك.. أصالة المطبخ اليمني بطابع فاخر',
  hero_title_en: 'Authentic Yemeni Hospitality, Crafted to Be Loved',
  hero_subtitle_ar:
    'في قلب محافظة عدن، نجمع بين عراقة مطابخ المراسيم وفخامة الضيافة المعاصرة في فرعي خور مكسر والمنصورة (جولة كالتكس).',
  hero_subtitle_en:
    'In the heart of Aden, Al Marasim unites centuries-old Yemeni culinary craft with refined contemporary dining across Khormaksar and Al Mansoura (Caltex Roundabout).',
  hero_image_url: INITIAL_IMAGES.hero,
  about_title_ar: 'حكاية المراسيم في عدن',
  about_title_en: 'The Story of Al Marasim in Aden',
  about_story_ar:
    'تأسست مطاعم ومطابخ المراسيم لتقدم تجربة طعام يمنية وعربية راقية تعكس كرم أهل عدن وأصالة المذاق التقليدي. يضم الفرع الرئيسي في مديرية المنصورة (جولة كالتكس) صالات عائلية واسعة وقاعات خاصة (VIP) وخدمة التوصيل والولائم، إلى جانب فرع خور مكسر.',
  about_story_en:
    'Al Marasim Restaurants & Kitchens brings elevated Yemeni and Arabic dining to Aden, featuring spacious family halls, VIP dining, catering, and delivery across Al Mansoura (Caltex Roundabout) and Khormaksar.',
  contact_email: '',
  contact_phone: '',
  currency_ar: 'ر.ي',
  currency_en: 'YER',
  delivery_fee_yer: '1500',
  ordering_enabled: 'true',
  menu_approved: 'false',
  show_unpriced_items: 'true',
  seo_title_ar: 'مطاعم ومطابخ المراسيم | عدن — خور مكسر والمنصورة',
  seo_title_en: 'AL MARASIM RESTAURANTS | Aden — Khormaksar & Al Mansoura',
  seo_description_ar:
    'القائمة الرسمية وطلبات الوجبات عبر واتساب من مطاعم ومطابخ المراسيم في عدن (خور مكسر والمنصورة - جولة كالتكس).',
  seo_description_en:
    'Explore the menu and order directly via branch-routed WhatsApp from Al Marasim Restaurants in Aden.',
  gallery_json: JSON.stringify(DEFAULT_GALLERY),
};

// Complete 26 Food-Type Categories — ONLY categories backed by user menu photo or verified web research start active!
const ALL_26_CATEGORIES = [
  { slug: 'pastries-pies', nameAr: 'الفطائر والمعجنات', nameEn: 'Pastries & Pies', mealTimes: 'breakfast,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 1, descriptionAr: 'فطائر بالجبن وكرواسون ودونات ودانيش طازجة.', descriptionEn: 'Fresh cheese pastries, croissants, donuts, and danish.' },
  { slug: 'shawarma', nameAr: 'الشاورما', nameEn: 'Shawarma', mealTimes: 'lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 2, descriptionAr: 'ساندويتش شاورما عربي متبل بعناية.', descriptionEn: 'Spiced Arabic shawarma wraps and platters.' },
  { slug: 'pizza', nameAr: 'البيتزا', nameEn: 'Pizza', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 3, descriptionAr: 'ميني بيتزا وبيتزا مارجريتا وخضار ودجاج.', descriptionEn: 'Mini pizza, margherita, vegetable, and chicken pizza.' },
  { slug: 'burgers', nameAr: 'البرجر', nameEn: 'Burgers', mealTimes: 'lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 4, descriptionAr: 'برجر دجاج وبرجر لحم طازج.', descriptionEn: 'Juicy chicken and beef burgers.' },
  { slug: 'sandwiches', nameAr: 'السندويشات', nameEn: 'Sandwiches', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 5, descriptionAr: 'تشكيلة سندويشات الأجبان والفاهيتا والشيش طاووق.', descriptionEn: 'Cheese sandwiches, fajita, and shish tawook wraps.' },
  { slug: 'grilled-madhbi', nameAr: 'المشويات', nameEn: 'Grills & Madhbi', mealTimes: 'lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 6, imageUrl: INITIAL_IMAGES.grill, descriptionAr: 'مشاوي الفحم وتكا الدجاج والمظبي.', descriptionEn: 'Charcoal-grilled meats, chicken tikka, and madhbi.' },
  { slug: 'chicken', nameAr: 'الدجاج', nameEn: 'Chicken', mealTimes: 'lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 7, imageUrl: INITIAL_IMAGES.madhbi, descriptionAr: 'بروست، دجاج مدفون، تشيكن فرايز، كرسبي رول.', descriptionEn: 'Broast, madfoon chicken, chicken fries, crispy roll.' },
  { slug: 'meats', nameAr: 'اللحوم', nameEn: 'Meats', mealTimes: 'lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 8, imageUrl: INITIAL_IMAGES.mandi, descriptionAr: 'لحم حنيذ ومندي وكدني بطاطا.', descriptionEn: 'Haneeth lamb, mandi, and kidney with potatoes.' },
  { slug: 'seafood', nameAr: 'الأسماك والمأكولات البحرية', nameEn: 'Fish & Seafood', mealTimes: 'lunch,dinner', source: 'suggested', isActive: false, sortOrder: 9, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
  { slug: 'mandi-haneeth', nameAr: 'الأرز والمندي والمظبي', nameEn: 'Rice, Mandi & Madhbi', mealTimes: 'lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 10, imageUrl: INITIAL_IMAGES.mandi, descriptionAr: 'رز بشاور، رز بالزعفران، حنيذ، مدفون، زربيان.', descriptionEn: 'Basmati rice, saffron rice, haneeth, madfoon, zurbian.' },
  { slug: 'stone-stews', nameAr: 'الوجبات الشعبية', nameEn: 'Traditional Dishes', mealTimes: 'breakfast,lunch,dinner', source: 'web_research', isActive: true, sortOrder: 11, imageUrl: INITIAL_IMAGES.fahsa, descriptionAr: 'أطباق يمنية وخليجية شعبية (برمة، فحسة، جريش، قرصان، مثلوثة).', descriptionEn: 'Traditional Yemeni & regional favorites.' },
  { slug: 'appetizers', nameAr: 'المقبلات', nameEn: 'Appetizers', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 12, descriptionAr: 'حمص ومقبلات باردة وساخنة.', descriptionEn: 'Hummus and hot/cold starters.' },
  { slug: 'salads', nameAr: 'السلطات', nameEn: 'Salads', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 13, descriptionAr: 'سلطة عربية وسلطة فواكه طازجة.', descriptionEn: 'Fresh Arabic salad and fruit salad.' },
  { slug: 'soups', nameAr: 'الشوربات', nameEn: 'Soups', mealTimes: 'lunch,dinner', source: 'suggested', isActive: false, sortOrder: 14, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
  { slug: 'fries-sides', nameAr: 'البطاطس والمقليات', nameEn: 'Fries & Sides', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 15, descriptionAr: 'شيبس، بطاط ويدجز، مكرونة ونودلز.', descriptionEn: 'Chips, potato wedges, noodles, and mac & cheese.' },
  { slug: 'natural-juices', nameAr: 'العصائر الطبيعية', nameEn: 'Natural Juices', mealTimes: 'breakfast,lunch,dinner', source: 'suggested', isActive: false, sortOrder: 16, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
  { slug: 'fresh-cocktails', nameAr: 'العصائر الطازجة والكوكتيلات', nameEn: 'Fresh Juices & Cocktails', mealTimes: 'breakfast,lunch,dinner', source: 'suggested', isActive: false, sortOrder: 17, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
  { slug: 'cold-drinks', nameAr: 'المشروبات الباردة', nameEn: 'Cold Drinks', mealTimes: 'breakfast,lunch,dinner', source: 'suggested', isActive: false, sortOrder: 18, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
  { slug: 'hot-drinks', nameAr: 'المشروبات الساخنة', nameEn: 'Hot Drinks', mealTimes: 'breakfast,dinner', source: 'web_research', isActive: true, sortOrder: 19, descriptionAr: 'شاي عدني بالحليب ومشروبات دافئة.', descriptionEn: 'Adeni milk tea and warm drinks.' },
  { slug: 'coffee', nameAr: 'القهوة', nameEn: 'Coffee', mealTimes: 'breakfast,lunch,dinner', source: 'web_research', isActive: true, sortOrder: 20, descriptionAr: 'أمريكانو، كابتشينو، سبانش لاتيه.', descriptionEn: 'Americano, Cappuccino, and Spanish Latte.' },
  { slug: 'traditional-desserts', nameAr: 'الحلويات', nameEn: 'Desserts', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', isActive: true, sortOrder: 21, imageUrl: INITIAL_IMAGES.masoub, descriptionAr: 'كنافة، بقلاوة، جاتو، تشيز كيك، كعكة عسل، براونيز، بيتي فور.', descriptionEn: 'Kunafa, baklava, gateau, cheesecake, honey cake, brownies, petit four.' },
  { slug: 'ice-cream', nameAr: 'الآيس كريم', nameEn: 'Ice Cream', mealTimes: 'lunch,dinner', source: 'suggested', isActive: false, sortOrder: 22, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
  { slug: 'family-meals', nameAr: 'الوجبات العائلية', nameEn: 'Family Meals', mealTimes: 'lunch,dinner', source: 'suggested', isActive: false, sortOrder: 23, descriptionAr: 'قسم مقترح — سطول وصواني الولائم العائلية.', descriptionEn: 'Suggested section — family platters and feasts.' },
  { slug: 'kids-meals', nameAr: 'وجبات الأطفال', nameEn: 'Kids Meals', mealTimes: 'lunch,dinner', source: 'suggested', isActive: false, sortOrder: 24, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
  { slug: 'offers-combos', nameAr: 'العروض والوجبات الاقتصادية', nameEn: 'Offers & Combos', mealTimes: 'lunch,dinner', source: 'suggested', isActive: false, sortOrder: 25, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
  { slug: 'addons-sauces', nameAr: 'الإضافات والصوصات', nameEn: 'Add-ons & Sauces', mealTimes: 'breakfast,lunch,dinner', source: 'suggested', isActive: false, sortOrder: 26, descriptionAr: 'قسم مقترح — يمكن تفعيله عند اعتماد الأصناف.', descriptionEn: 'Suggested section — enable once items are confirmed.' },
];

interface SeedItem {
  slug: string;
  catSlug: string;
  nameAr: string;
  nameEn: string;
  mealTimes: string;
  source: 'user_menu_photo' | 'web_research';
  sourceNote: string;
  needsReview?: boolean;
  notesAr?: string;
  notesEn?: string;
}

// 51 exact items extracted from the user's attached Al Marasim printed menu photo (IMG-20261227-WA0001_022c2281.jpg)
// NO invented prices — priceYer: 0, priceConfirmed: false!
const PHOTO_MENU_ITEMS: SeedItem[] = [
  // Breakfast column (right)
  { slug: 'menu-mini-pizza', catSlug: 'pizza', nameAr: 'ميني بيتزا', nameEn: 'Mini Pizza', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-cheese-pastry', catSlug: 'pastries-pies', nameAr: 'فطيرة بالجبن', nameEn: 'Cheese Pastry', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-croissant', catSlug: 'pastries-pies', nameAr: 'كرواسون بالجبنة / شوكولاتة', nameEn: 'Croissant with Cheese / Chocolate', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-donuts', catSlug: 'pastries-pies', nameAr: 'دونات', nameEn: 'Donuts', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-cheese-thyme-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش جبن بالزعتر', nameEn: 'Cheese & Thyme Sandwich', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-cheese-olive-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش جبن بالزيتون', nameEn: 'Cheese & Olive Sandwich', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-cheese-pepper-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش جبن بالفلفل', nameEn: 'Cheese & Pepper Sandwich', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-cheese-nigella-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش جبن بحبة البركة', nameEn: 'Cheese & Nigella Seed Sandwich', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-white-cheese-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش جبنة بيضاء', nameEn: 'White Cheese Sandwich', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-cream-cheese-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش جبنة كريمي', nameEn: 'Cream Cheese Sandwich', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-triangle-cheese-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش جبن مثلث', nameEn: 'Triangle Cheese Sandwich', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-chips', catSlug: 'fries-sides', nameAr: 'شيبس', nameEn: 'Chips', mealTimes: 'breakfast,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-hummus', catSlug: 'appetizers', nameAr: 'حمص', nameEn: 'Hummus', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-potato-wedges', catSlug: 'fries-sides', nameAr: 'بطاط ويدجز', nameEn: 'Potato Wedges', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-fruit-salad', catSlug: 'salads', nameAr: 'سلطة فواكه', nameEn: 'Fruit Salad', mealTimes: 'breakfast,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },
  { slug: 'menu-arabic-salad', catSlug: 'salads', nameAr: 'سلطة عربية', nameEn: 'Arabic Salad', mealTimes: 'breakfast,lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الفطور)' },

  // Lunch column (middle)
  { slug: 'menu-noodles', catSlug: 'fries-sides', nameAr: 'مكرونة نودلز (خضار / دجاج)', nameEn: 'Noodles (Vegetables / Chicken)', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-mac-cheese', catSlug: 'fries-sides', nameAr: 'مكرونة بالجبن', nameEn: 'Macaroni & Cheese', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-chicken-fries', catSlug: 'chicken', nameAr: 'تشيكن فرايز', nameEn: 'Chicken Fries', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-broast-chicken', catSlug: 'chicken', nameAr: 'بروست دجاج', nameEn: 'Fried Chicken (Broast)', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-crispy-roll', catSlug: 'chicken', nameAr: 'كرسبي رول', nameEn: 'Crispy Roll', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-basmati-rice', catSlug: 'mandi-haneeth', nameAr: 'رز بشاور', nameEn: 'Basmati Rice', mealTimes: 'lunch', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-saffron-rice', catSlug: 'mandi-haneeth', nameAr: 'رز بالزعفران', nameEn: 'Saffron Rice', mealTimes: 'lunch', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-haneeth-lamb', catSlug: 'meats', nameAr: 'لحم حنيذ', nameEn: 'Haneeth Lamb', mealTimes: 'lunch', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-madfoon-chicken', catSlug: 'chicken', nameAr: 'دجاج مدفون', nameEn: 'Madfoon Chicken', mealTimes: 'lunch', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-chicken-burger', catSlug: 'burgers', nameAr: 'برجر دجاج', nameEn: 'Chicken Burger', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-beef-burger', catSlug: 'burgers', nameAr: 'برجر لحم', nameEn: 'Beef Burger', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-fajita-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش فاهيتا', nameEn: 'Fajita Sandwich', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-arabic-shawarma-sw', catSlug: 'shawarma', nameAr: 'ساندويتش شورما عربي', nameEn: 'Arabic Shawarma Sandwich', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-shish-tawook-sw', catSlug: 'sandwiches', nameAr: 'ساندويتش شيش طاووق', nameEn: 'Shish Tawook Sandwich', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-chicken-tikka', catSlug: 'grilled-madhbi', nameAr: 'دجاج تكا', nameEn: 'Chicken Tikka', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },
  { slug: 'menu-kidney-potatoes', catSlug: 'meats', nameAr: 'كدني بطاطا', nameEn: 'Kidney with Potatoes', mealTimes: 'lunch', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود وجبات الغداء)' },

  // Pizza section (partially occluded by thumb in photo — flagged for review!)
  { slug: 'menu-margherita-pizza', catSlug: 'pizza', nameAr: 'بيتزا مارجريتا', nameEn: 'Margherita Pizza', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (قسم البيتزا — جزء مغطى)', needsReview: true, notesAr: 'جزء من السطر مغطى باليد في الصورة — يرجى المراجعة قبل الاعتماد.', notesEn: 'Partially occluded in photo — please verify before publishing.' },
  { slug: 'menu-vegetable-pizza', catSlug: 'pizza', nameAr: 'بيتزا خضار', nameEn: 'Vegetable Pizza', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (قسم البيتزا — جزء مغطى)', needsReview: true, notesAr: 'جزء من السطر مغطى باليد في الصورة — يرجى المراجعة قبل الاعتماد.', notesEn: 'Partially occluded in photo — please verify before publishing.' },
  { slug: 'menu-chicken-pizza', catSlug: 'pizza', nameAr: 'بيتزا دجاج', nameEn: 'Chicken Pizza', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (قسم البيتزا — جزء مغطى بالإبهام)', needsReview: true, notesAr: 'مغطى جزئيًا بالإبهام — يرجى تأكيد الاسم العربي والإنجليزي.', notesEn: 'Partially covered by thumb — please verify full name.' },

  // Desserts & Pastries column (left)
  { slug: 'menu-petit-four', catSlug: 'traditional-desserts', nameAr: 'بيتي فور', nameEn: 'Petit Four', mealTimes: 'breakfast,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-cookies', catSlug: 'traditional-desserts', nameAr: 'كوكيز', nameEn: 'Cookies', mealTimes: 'breakfast,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-hot-kunafa', catSlug: 'traditional-desserts', nameAr: 'كنافة ساخنة', nameEn: 'Hot Kunafa', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-baklava', catSlug: 'traditional-desserts', nameAr: 'بقلاوة', nameEn: 'Baklava', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-choc-gateau', catSlug: 'traditional-desserts', nameAr: 'جاتو شوكولاتة', nameEn: 'Chocolate Gateau', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-vanilla-gateau', catSlug: 'traditional-desserts', nameAr: 'جاتو فانيلا', nameEn: 'Vanilla Gateau', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-strawberry-gateau', catSlug: 'traditional-desserts', nameAr: 'جاتو فراولة', nameEn: 'Strawberry Gateau', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-english-cake', catSlug: 'traditional-desserts', nameAr: 'إنجلش كيك', nameEn: 'English Cake', mealTimes: 'breakfast,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-cupcake', catSlug: 'traditional-desserts', nameAr: 'كب كيك', nameEn: 'Cupcake', mealTimes: 'breakfast,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-saffron-cake', catSlug: 'traditional-desserts', nameAr: 'كيك بالزعفران', nameEn: 'Saffron Cake', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-tres-leches', catSlug: 'traditional-desserts', nameAr: 'تريليتشا', nameEn: 'Tres Leches Cake', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-honey-cake', catSlug: 'traditional-desserts', nameAr: 'كعكة عسل', nameEn: 'Honey Cake', mealTimes: 'breakfast,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-cheesecake', catSlug: 'traditional-desserts', nameAr: 'تشيز كيك', nameEn: 'Cheesecake', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-brownies', catSlug: 'traditional-desserts', nameAr: 'براونيز', nameEn: 'Brownies', mealTimes: 'lunch,dinner', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)' },
  { slug: 'menu-danish-1', catSlug: 'pastries-pies', nameAr: 'دانيش 1', nameEn: 'Danish 1', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)', needsReview: true, notesAr: 'يرجى تحديد نكهة دانيش 1 من إدارة المطعم.', notesEn: 'Please specify flavor for Danish 1.' },
  { slug: 'menu-danish-2', catSlug: 'pastries-pies', nameAr: 'دانيش 2', nameEn: 'Danish 2', mealTimes: 'breakfast', source: 'user_menu_photo', sourceNote: 'صورة المنيو المرفقة (عمود الحلويات والمعجنات)', needsReview: true, notesAr: 'يرجى تحديد نكهة دانيش 2 من إدارة المطعم.', notesEn: 'Please specify flavor for Danish 2.' },

  // Verified web research items (dleeladen.com & menubarcode.com) — NO invented prices!
  { slug: 'web-musahab-almarasim', catSlug: 'chicken', nameAr: 'مسحب المراسيم', nameEn: 'Al Marasim Musahab Chicken', mealTimes: 'lunch,dinner', source: 'web_research', sourceNote: 'مصدر عام: دليل عدن (dleeladen.com)', needsReview: true },
  { slug: 'web-zurbian', catSlug: 'mandi-haneeth', nameAr: 'زربيان', nameEn: 'Zurbian', mealTimes: 'lunch', source: 'web_research', sourceNote: 'مصدر عام: بحث ويب عن مطاعم المراسيم عدن', needsReview: true },
  { slug: 'web-jareesh', catSlug: 'stone-stews', nameAr: 'جريش', nameEn: 'Jareesh', mealTimes: 'lunch', source: 'web_research', sourceNote: 'مصدر عام: دليل عدن (dleeladen.com)', needsReview: true },
  { slug: 'web-qursan', catSlug: 'stone-stews', nameAr: 'قرصان', nameEn: 'Qursan', mealTimes: 'lunch', source: 'web_research', sourceNote: 'مصدر عام: دليل عدن (dleeladen.com)', needsReview: true },
  { slug: 'web-mathlotha', catSlug: 'stone-stews', nameAr: 'مثلوثة (لحم / دجاج)', nameEn: 'Mathlotha (Lamb / Chicken)', mealTimes: 'lunch', source: 'web_research', sourceNote: 'مصدر عام: دليل عدن (dleeladen.com)', needsReview: true },
  { slug: 'web-areeka', catSlug: 'traditional-desserts', nameAr: 'عريكة', nameEn: 'Areeka', mealTimes: 'breakfast,dinner', source: 'web_research', sourceNote: 'مصدر عام: دليل عدن (dleeladen.com)', needsReview: true },
  { slug: 'web-americano', catSlug: 'coffee', nameAr: 'أمريكانو', nameEn: 'Americano', mealTimes: 'breakfast,lunch,dinner', source: 'web_research', sourceNote: 'مصدر عام: menubarcode.com / dleeladen.com', needsReview: true },
  { slug: 'web-cappuccino', catSlug: 'coffee', nameAr: 'كابتشينو', nameEn: 'Cappuccino', mealTimes: 'breakfast,lunch,dinner', source: 'web_research', sourceNote: 'مصدر عام: menubarcode.com / dleeladen.com', needsReview: true },
  { slug: 'web-spanish-latte', catSlug: 'coffee', nameAr: 'سبانش لاتيه', nameEn: 'Spanish Latte', mealTimes: 'breakfast,lunch,dinner', source: 'web_research', sourceNote: 'مصدر عام: menubarcode.com / dleeladen.com', needsReview: true },
  { slug: 'web-adeni-tea', catSlug: 'hot-drinks', nameAr: 'شاي عدني بالحليب', nameEn: 'Adeni Milk Tea', mealTimes: 'breakfast,dinner', source: 'web_research', sourceNote: 'مصدر عام: دليل عدن (dleeladen.com)', needsReview: true },
];

async function runSeed() {
  // 1. Branches (Khormaksar & Al Mansoura Caltex Roundabout) — NO hardcoded WhatsApp numbers!
  const branchDefs = [
    {
      slug: 'khormaksar',
      nameAr: 'فرع خور مكسر – عدن',
      nameEn: 'Khormaksar Branch – Aden',
      addressAr: 'خور مكسر، محافظة عدن، اليمن',
      addressEn: 'Khormaksar District, Aden, Yemen',
      phone: '',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Khormaksar+Aden+Yemen',
      openingHoursAr: 'يوميًا من 12:00 ظهرًا حتى 12:00 منتصف الليل',
      openingHoursEn: 'Daily from 12:00 PM to 12:00 AM',
      isAcceptingOrders: true,
      sortOrder: 1,
    },
    {
      slug: 'mansoura',
      nameAr: 'فرع المنصورة – عدن',
      nameEn: 'Al Mansoura Branch – Aden',
      addressAr: 'المنصورة – جولة كالتكس، محافظة عدن، اليمن',
      addressEn: 'Al Mansoura – Caltex Roundabout, Aden, Yemen',
      phone: '',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Al+Marasim+Restaurant+Caltex+Mansoura+Aden',
      openingHoursAr: 'يوميًا من 12:00 ظهرًا حتى 12:00 منتصف الليل',
      openingHoursEn: 'Daily from 12:00 PM to 12:00 AM',
      isAcceptingOrders: true,
      sortOrder: 2,
    },
  ];

  for (const b of branchDefs) {
    await db.insert(branches).values(b).onConflictDoNothing({ target: branches.slug });
    const [existing] = await db
      .select({ id: branches.id })
      .from(branches)
      .where(eq(branches.slug, b.slug))
      .limit(1);

    if (existing) {
      await db
        .insert(branchWhatsappSettings)
        .values({
          branchId: existing.id,
          whatsappNumber: '',
          isEnabled: false,
          isConfigured: false,
        })
        .onConflictDoNothing({ target: branchWhatsappSettings.branchId });
    }
  }

  // 2. Website settings defaults
  for (const [key, valueText] of Object.entries(DEFAULT_SETTINGS)) {
    await db
      .insert(websiteSettings)
      .values({ key, valueText })
      .onConflictDoNothing({ target: websiteSettings.key });
  }

  // 3. Upsert all 26 food-type categories (non-destructive)
  for (const cat of ALL_26_CATEGORIES) {
    await db
      .insert(categories)
      .values({
        slug: cat.slug,
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        descriptionAr: cat.descriptionAr,
        descriptionEn: cat.descriptionEn,
        imageUrl: cat.imageUrl || '',
        mealTimes: cat.mealTimes,
        source: cat.source,
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
      })
      .onConflictDoNothing({ target: categories.slug });
  }

  // Fetch all category IDs by slug
  const allCats = await db.select().from(categories);
  const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

  // 4. Seed the 51 real menu-photo items + 10 verified web-research items (NO invented prices!)
  let orderIndex = 10;
  for (const item of PHOTO_MENU_ITEMS) {
    const categoryId = catBySlug.get(item.catSlug);
    if (!categoryId) continue;
    orderIndex++;
    await db
      .insert(products)
      .values({
        categoryId,
        slug: item.slug,
        nameAr: item.nameAr,
        nameEn: item.nameEn,
        descriptionAr: item.sourceNote,
        descriptionEn:
          item.source === 'user_menu_photo'
            ? 'Extracted directly from the attached Al Marasim printed menu photo.'
            : 'Public listing found via web research (dleeladen.com / menubarcode.com).',
        priceYer: 0,
        priceConfirmed: false,
        imageUrl: '',
        mealTimes: item.mealTimes,
        availabilityDays: 'all',
        sizesJson: '[]',
        addonsJson: '[]',
        isAvailable: true,
        isVisible: !item.needsReview,
        isFeatured: false,
        isNew: false,
        isPopular: false,
        needsReview: Boolean(item.needsReview),
        isDraftSample: false,
        source: item.source,
        sourceNote: item.sourceNote,
        prepTimeMinutes: 20,
        notesAr: item.notesAr || 'السعر غير مذكور في المصدر — يرجى إدخال السعر الرسمي واعتماده من لوحة التحكم.',
        notesEn: item.notesEn || 'Price not shown in source — awaiting admin price entry and approval.',
        sortOrder: orderIndex,
      })
      .onConflictDoNothing({ target: products.slug });
  }

  // 5. Keep the 5 illustrative photographed dishes from Turn 1 if missing
  const mandiCatId = catBySlug.get('mandi-haneeth');
  const grillCatId = catBySlug.get('grilled-madhbi');
  const stewCatId = catBySlug.get('stone-stews');
  const dessertCatId = catBySlug.get('traditional-desserts');

  if (mandiCatId && grillCatId && stewCatId && dessertCatId) {
    const sampleProducts = [
      {
        categoryId: mandiCatId,
        slug: 'sample-royal-lamb-mandi',
        nameAr: 'مندي لحم بلدي بالزعفران (عينة)',
        nameEn: 'Royal Saffron Lamb Mandi (Sample)',
        descriptionAr: 'نموذج توضيحي بصورة مولّدة عالية الجودة — يرجى اعتماد السعر الرسمي من لوحة التحكم.',
        descriptionEn: 'Illustrative sample dish — please confirm official pricing in admin.',
        priceYer: 12000,
        priceConfirmed: false,
        imageUrl: INITIAL_IMAGES.mandi,
        mealTimes: 'lunch,dinner',
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDraftSample: true,
        source: 'sample',
        sourceNote: 'صورة توضيحية مولّدة للتصميم',
        prepTimeMinutes: 25,
        notesAr: 'صورة توضيحية — صنف تجريبي قبل الاعتماد النهائي',
        notesEn: 'Illustrative photo — sample menu item pending approval',
        sortOrder: 1,
      },
      {
        categoryId: grillCatId,
        slug: 'sample-chicken-madhbi',
        nameAr: 'مظبي دجاج على الفحم (عينة)',
        nameEn: 'Charcoal Chicken Madhbi (Sample)',
        descriptionAr: 'نموذج توضيحي بصورة مولّدة عالية الجودة — يرجى اعتماد السعر الرسمي.',
        descriptionEn: 'Illustrative sample dish — please confirm official pricing in admin.',
        priceYer: 5500,
        priceConfirmed: false,
        imageUrl: INITIAL_IMAGES.madhbi,
        mealTimes: 'lunch,dinner',
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDraftSample: true,
        source: 'sample',
        sourceNote: 'صورة توضيحية مولّدة للتصميم',
        prepTimeMinutes: 20,
        notesAr: 'صورة توضيحية — صنف تجريبي قبل الاعتماد النهائي',
        notesEn: 'Illustrative photo — sample menu item pending approval',
        sortOrder: 2,
      },
      {
        categoryId: stewCatId,
        slug: 'sample-stone-fahsa',
        nameAr: 'فحسة لحم حجرية مع ملوج (عينة)',
        nameEn: 'Stone-Pot Beef Fahsa with Malawah (Sample)',
        descriptionAr: 'نموذج توضيحي بصورة مولّدة عالية الجودة — يرجى اعتماد السعر الرسمي.',
        descriptionEn: 'Illustrative sample dish — please confirm official pricing in admin.',
        priceYer: 6500,
        priceConfirmed: false,
        imageUrl: INITIAL_IMAGES.fahsa,
        mealTimes: 'lunch,dinner',
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDraftSample: true,
        source: 'sample',
        sourceNote: 'صورة توضيحية مولّدة للتصميم',
        prepTimeMinutes: 20,
        notesAr: 'صورة توضيحية — صنف تجريبي قبل الاعتماد النهائي',
        notesEn: 'Illustrative photo — sample menu item pending approval',
        sortOrder: 3,
      },
      {
        categoryId: grillCatId,
        slug: 'sample-mixed-grill-platter',
        nameAr: 'صحن مشاوي المراسيم المشكل (عينة)',
        nameEn: 'Al Marasim Mixed Grill Platter (Sample)',
        descriptionAr: 'نموذج توضيحي بصورة مولّدة عالية الجودة — يرجى اعتماد السعر الرسمي.',
        descriptionEn: 'Illustrative sample dish — please confirm official pricing in admin.',
        priceYer: 14500,
        priceConfirmed: false,
        imageUrl: INITIAL_IMAGES.grill,
        mealTimes: 'dinner',
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDraftSample: true,
        source: 'sample',
        sourceNote: 'صورة توضيحية مولّدة للتصميم',
        prepTimeMinutes: 30,
        notesAr: 'صورة توضيحية — صنف تجريبي قبل الاعتماد النهائي',
        notesEn: 'Illustrative photo — sample menu item pending approval',
        sortOrder: 4,
      },
      {
        categoryId: dessertCatId,
        slug: 'sample-royal-masoub',
        nameAr: 'معصوب ملكي بالقشطة والعسل (عينة)',
        nameEn: 'Royal Masoub with Cream & Honey (Sample)',
        descriptionAr: 'نموذج توضيحي بصورة مولّدة عالية الجودة — يرجى اعتماد السعر الرسمي.',
        descriptionEn: 'Illustrative sample dish — please confirm official pricing in admin.',
        priceYer: 3800,
        priceConfirmed: false,
        imageUrl: INITIAL_IMAGES.masoub,
        mealTimes: 'breakfast,dinner',
        isAvailable: true,
        isVisible: true,
        isFeatured: true,
        isDraftSample: true,
        source: 'sample',
        sourceNote: 'صورة توضيحية مولّدة للتصميم',
        prepTimeMinutes: 15,
        notesAr: 'صورة توضيحية — صنف تجريبي قبل الاعتماد النهائي',
        notesEn: 'Illustrative photo — sample menu item pending approval',
        sortOrder: 5,
      },
    ];

    const inserted = await db
      .insert(products)
      .values(sampleProducts)
      .onConflictDoNothing({ target: products.slug })
      .returning();

    for (const p of inserted) {
      await db.insert(productImages).values({
        productId: p.id,
        imageUrl: p.imageUrl,
        altAr: p.nameAr,
        altEn: p.nameEn,
        isPrimary: true,
        sortOrder: 1,
      });
    }
  }

  // 6. Seed 1 draft offer if empty
  const existingOffers = await db.select({ id: offers.id }).from(offers).limit(1);
  if (existingOffers.length === 0) {
    await db.insert(offers).values({
      titleAr: 'عرض الوليمة العائلية التجريبي',
      titleEn: 'Sample Family Feast Offer',
      descriptionAr:
        'مثال عرض قابل للتعديل أو التعطيل من لوحة التحكم: صينية مندي لحم ومظبي دجاج مع الفحسة والملوج.',
      descriptionEn:
        'Editable sample offer managed from the admin dashboard.',
      offerPriceYer: 24000,
      originalPriceYer: 28000,
      imageUrl: INITIAL_IMAGES.hero,
      startsAt: '2026-12-01',
      endsAt: '2027-03-31',
      isActive: true,
      isDraftSample: true,
      sortOrder: 1,
    });
  }
}

export async function ensureSeeded(): Promise<void> {
  if (seedCompleted) return;
  if (!seedPromise) {
    seedPromise = runSeed()
      .then(() => {
        seedCompleted = true;
      })
      .catch((err) => {
        seedPromise = null;
        throw err;
      });
  }
  return seedPromise;
}
