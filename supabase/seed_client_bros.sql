-- Client Bros / Ekam Kunafa House — Idempotent Master Data Seed
-- Run after applying migrations 0001 through 0009.

insert into public.products (code, name, unit, pack_size, base_price, moq, min_ready_stock, ready_stock, gst_rate)
values
  ('CHS', 'Classic Cheese Kunafa', 'pc', '120 g, single tray', 62, 30, 1000, 840, 5),
  ('PST', 'Pistachio Kunafa', 'pc', '120 g, single tray', 78, 30, 1000, 1260, 5),
  ('NUT', 'Nutella Kunafa', 'pc', '120 g, single tray', 72, 20, 500, 210, 5),
  ('CUP', 'Kunafa Cups (mini)', 'pc', '60 g cup with lid', 38, 50, 500, 620, 5),
  ('TRY', 'Party Tray 10"', 'tray', 'Serves 12, 1.4 kg', 690, 10, 40, 22, 5),
  ('KTF', 'Kataifi Dough (frozen)', 'kg', '1 kg pack', 240, 10, 150, 180, 5),
  ('DCF', 'Dubai Chocolate Filling', 'kg', '1 kg tub', 1150, 5, 60, 64, 5),
  ('ROL', 'Kunafa Rolls', 'pc', '80 g roll', 46, 40, 500, 540, 5)
on conflict (code) do nothing;

insert into public.raw_materials (code, name, name_hi, unit, current_stock, latest_rate, reorder_level)
values
  ('KAT', 'Kataifi Pastry Shreds', 'कताइफी सेवइयां', 'kg', 145, 260, 40),
  ('CHE', 'Akawi / Mozzarella Kunafa Cheese', 'कुनाफा चीज़', 'kg', 92, 440, 30),
  ('PST', 'Iranian Pistachio Kernel', 'पिस्ता गिरी', 'kg', 24, 1680, 10),
  ('GHE', 'Pure Clarified Butter (Ghee)', 'शुद्ध देसी घी', 'L', 48, 620, 15),
  ('NUT', 'Hazelnut Cocoa Spread', 'हेज़लनट चॉकलेट स्प्रेड', 'kg', 34, 780, 12),
  ('SYR', 'Rose & Blossom Sugar Syrup', 'गुलाब चाशनी', 'L', 68, 95, 20),
  ('TRY', 'Foil / Cup Packaging Unit', 'फॉइल ट्रे / कप', 'pc', 2400, 4.5, 600)
on conflict (code) do nothing;
