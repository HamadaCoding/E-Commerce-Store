USE moda_store;

INSERT INTO categories (name, subcategories) VALUES
('Men', 'Casual,Outerwear,Formal'),
('Women', 'Dresses,Casual,Sportswear'),
('Kids', 'Boys,Girls');

INSERT INTO products (category_id, subcategory, name, name_ar, description, description_ar, image_url, price, stock_quantity, b est_selling_score) VALUES
(1, 'Casual', 'Men Classic Tee', 'تيشيرت كلاسيكي للرجال', 'Soft cotton crew-neck tee for daily wear.', 'تيشيرت قطني ناعم برقبة دائرية للارتداء اليومي.', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=900&auto=format&fit=crop', 39.00, 120, 200),
(1, 'Outerwear', 'Men Urban Jacket', 'جاكيت حضري للرجال', 'Water-resistant lightweight jacket.', 'جاكيت خفيف مقاوم للماء.', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=900&auto=format&fit=crop', 129.00, 46, 180),
(1, 'Formal', 'Men Tailored Suit', 'بدلة رسمية للرجال', 'Slim-fit formal suit for premium occasions.', 'بدلة رسمية بقصة ضيقة للمناسبات الراقية.', 'https://images.unsplash.com/photo-1592878904946-b3cd66dc5b9f?q=80&w=900&auto=format&fit=crop', 299.00, 22, 160),
(2, 'Dresses', 'Women Evening Dress', 'فستان سهرة للنساء', 'Elegant flowing dress with modern cut.', 'فستان أنيق بقصة عصرية.', 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?q=80&w=900&auto=format&fit=crop', 189.00, 35, 220),
(2, 'Casual', 'Women Relaxed Set', 'طقم كاجوال للنساء', 'Comfortable two-piece casual set.', 'طقم مريح من قطعتين للاستخدام اليومي.', 'https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=900&auto=format&fit=crop', 99.00, 68, 175),
(2, 'Sportswear', 'Women Active Fit', 'ملابس رياضية للنساء', 'Breathable sportswear with stretch.', 'ملابس رياضية قابلة للتمدد وتهوية جيدة.', 'https://images.unsplash.com/photo-1506629905607-d405b7a2f0a2?q=80&w=900&auto=format&fit=crop', 84.00, 58, 143),
(3, 'Boys', 'Kids Boys Hoodie', 'هودي أولاد', 'Warm fleece hoodie for active boys.', 'هودي فليس دافئ للأولاد النشطين.', 'https://images.unsplash.com/photo-1519340241574-2cec6aef0c01?q=80&w=900&auto=format&fit=crop', 49.00, 90, 130),
(3, 'Girls', 'Kids Girls Dress', 'فستان بناتي', 'Light cotton dress with floral pattern.', 'فستان قطني خفيف بنقشة زهرية.', 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?q=80&w=900&auto=format&fit=crop', 55.00, 75, 155);
