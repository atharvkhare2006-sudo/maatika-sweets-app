-- Maati Ka Sweets and Snacks - Seed Data (Products & Offers)
-- Note: Default Admin and Demo Customer accounts are seeded securely with BCrypt hashes
-- by Spring Boot DataInitializer on startup.

USE maatika_db;

INSERT INTO products (
  slug, name, category, festival_tag, description, weight_label,
  price, delivery_mode, prep_time_label, batch_code, fssai_badge,
  image_url, is_popular, is_available, stock_packs
) VALUES
(
  'puran-poli',
  'Puran Poli',
  'SWEETS',
  'Gudi Padwa & Holi',
  'Soft whole-wheat flatbread stuffed with sweet chana dal, jaggery, cardamom, and pure ghee.',
  '4 pcs (320g)',
  250.00,
  'LOCAL_FRESH',
  'Same-day Indore',
  'MK-PP-106',
  'Fresh Batch-Dated',
  '/images/puran-poli.jpg',
  1,
  1,
  35
),
(
  'modak',
  'Ukadiche Modak',
  'SWEETS',
  'Ganesh Chaturthi',
  'Steamed rice-flour dumplings filled with fresh grated coconut, jaggery, and nutmeg.',
  '6 pcs (300g)',
  260.00,
  'LOCAL_FRESH',
  'Fresh Morning Batch',
  'MK-MD-104',
  'Fresh Batch-Dated',
  '/images/modak.jpg',
  1,
  1,
  40
),
(
  'anarse',
  'Sesame Anarse',
  'SWEETS',
  'Diwali Faral',
  'Traditional fermented rice-jaggery discs coated in toasted white sesame and poppy seeds.',
  '250g Sealed',
  250.00,
  'COURIER_READY',
  '14-day Shelf Life',
  'MK-AN-208',
  'Sealed Kitchen Pack',
  '/images/anarse.jpg',
  0,
  1,
  45
),
(
  'chakli',
  'Bhajani Chakli',
  'SNACKS',
  'Diwali Faral',
  'Crisp roasted multi-grain bhajani spirals spiced with cumin, ajwain, and sesame.',
  '250g Sealed',
  240.00,
  'COURIER_READY',
  '21-day Shelf Life',
  'MK-CK-211',
  'Sealed Kitchen Pack',
  '/images/chakli.jpg',
  1,
  1,
  60
),
(
  'shankarpali',
  'Crispy Shankarpali',
  'SNACKS',
  'Diwali Faral',
  'Flaky golden diamond bites cooked in pure ghee with subtle cardamom sweetness.',
  '250g Sealed',
  220.00,
  'COURIER_READY',
  '21-day Shelf Life',
  'MK-SK-215',
  'Sealed Kitchen Pack',
  '/images/shankarpali.jpg',
  1,
  1,
  55
),
(
  'bhakarwadi',
  'Pune Bhakarwadi',
  'SNACKS',
  'Tea-Time Classic',
  'Crunchy spiced pinwheels filled with coconut, tamarind-jaggery masala, and fennel.',
  '250g Sealed',
  250.00,
  'COURIER_READY',
  '25-day Shelf Life',
  'MK-BK-219',
  'Sealed Kitchen Pack',
  '/images/bhakarwadi.jpg',
  0,
  1,
  50
),
(
  'diwali-faral-box',
  'Diwali Faral Box',
  'GIFT_BOXES',
  'Festive Gift Box',
  'Signature sealed gift box pairing Chakli, Shankarpali, and Anarse for family gifting.',
  '750g Combo',
  690.00,
  'COURIER_READY',
  'Gift-Ready Seal',
  'MK-DF-301',
  'Curated Gift Pack',
  '/images/faral-box.jpg',
  1,
  1,
  30
),
(
  'maharashtra-gift-box',
  'Maharashtra Gift Box',
  'GIFT_BOXES',
  'Office & Family Box',
  'Curated assortment of authentic Maharashtrian sweets and faral for offices and festivals.',
  '1 kg Premium',
  890.00,
  'LOCAL_FRESH',
  'Bulk & Local Ready',
  'MK-MG-304',
  'Curated Gift Pack',
  '/images/gift-box.jpg',
  1,
  1,
  25
)
ON DUPLICATE KEY UPDATE
  price = VALUES(price),
  description = VALUES(description),
  image_url = VALUES(image_url),
  stock_packs = VALUES(stock_packs);

INSERT INTO offers (
  code, title, subtitle, badge_text, discount_percent, min_order_amount, offer_type, is_active
) VALUES
(
  'THIRD10',
  '10% OFF on 3rd Order',
  'Automatic loyalty reward applied when you place your 3rd Maati Ka order.',
  'LOYALTY 10%',
  10,
  0.00,
  'THIRD_ORDER_LOYALTY',
  1
),
(
  'FARAL15',
  'Festive Gift Box Saving',
  'Save 15% on curated Diwali Faral & Maharashtra Gift Boxes above Rs. 650.',
  'FESTIVE 15%',
  15,
  650.00,
  'PROMO_CODE',
  1
),
(
  'OFFICE12',
  'Bulk Office Festival Orders',
  'Special 12% corporate & society festive pricing on orders of Rs. 1500+.',
  'BULK 12%',
  12,
  1500.00,
  'BULK_OFFICE',
  1
)
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  subtitle = VALUES(subtitle),
  discount_percent = VALUES(discount_percent),
  is_active = VALUES(is_active);
