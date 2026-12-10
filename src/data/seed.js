// Sample catalogue. Used in demo mode and by Admin → Products → "Load sample products".
// Prices, bulk tiers and HSN codes are placeholders — set real values in the admin panel.
// stock: null = made to order (no stock tracking). Set a number to track stock.
export const SEED_PRODUCTS = [
  {
    id: 'campaign-caps', model: 'cap', order: 1, featured: true, active: true,
    price: 35, minOrder: 100, colors: ['#FF6B00', '#FFFFFF', '#138808', '#1E40AF'],
    tiers: [{ min: 500, price: 31 }, { min: 2000, price: 28 }], stock: null, lowStockAt: 100, hsn: '6505', gstRate: 5,
    images: ['/img/cap.webp'],
    name: { en: 'Campaign Caps', mr: 'प्रचार टोप्या', hi: 'प्रचार टोपियाँ' },
    desc: {
      en: 'Custom printed caps with your party logo, slogan or candidate name. Cotton, polyester and blends — ideal for rallies.',
      mr: 'पक्षाचा लोगो, घोषवाक्य किंवा उमेदवाराचे नाव छापलेल्या टोप्या. कॉटन, पॉलिस्टर — रॅलीसाठी उत्तम.',
      hi: 'पार्टी लोगो, नारा या उम्मीदवार के नाम के साथ प्रिंटेड टोपियाँ। कॉटन, पॉलिएस्टर — रैलियों के लिए आदर्श।',
    },
    specs: { material: 'Cotton / Polyester', print: 'Screen / Digital', sizes: 'Free size (adjustable)', delivery: '3–5 days' },
  },
  {
    id: 'election-flags', model: 'flag', order: 2, featured: true, active: true,
    price: 18, minOrder: 200, colors: ['#FF6B00', '#138808', '#1E40AF', '#DC2626'],
    tiers: [{ min: 1000, price: 15 }, { min: 5000, price: 13 }], stock: null, lowStockAt: 100, hsn: '6307', gstRate: 5,
    images: ['/img/flag.webp'],
    name: { en: 'Election Flags', mr: 'निवडणूक झेंडे', hi: 'चुनाव झंडे' },
    desc: {
      en: 'Durable rally flags — handheld, pole-mounted or car flags. UV-resistant dye-sublimation print.',
      mr: 'टिकाऊ रॅली झेंडे — हातातील, खांबावरचे किंवा गाडीवरचे. UV-प्रतिरोधक छपाई.',
      hi: 'टिकाऊ रैली झंडे — हाथ वाले, पोल वाले या गाड़ी वाले। UV-प्रतिरोधी प्रिंट।',
    },
    specs: { material: 'Nylon / Polyester', print: 'Dye sublimation', sizes: '12×18 in to 4×6 ft', delivery: '2–4 days' },
  },
  {
    id: 'custom-sarees', model: 'saree', order: 3, featured: true, active: true,
    price: 220, minOrder: 50, colors: ['#FF6B00', '#138808', '#1E40AF', '#BE185D'],
    tiers: [{ min: 200, price: 205 }, { min: 500, price: 190 }], stock: null, lowStockAt: 100, hsn: '5407', gstRate: 5,
    images: ['/img/saree.webp'],
    name: { en: 'Custom Sarees', mr: 'प्रचार साड्या', hi: 'प्रचार साड़ियाँ' },
    desc: {
      en: 'Party-colour printed sarees in cotton and polyester. Culturally impactful for women’s outreach.',
      mr: 'पक्षाच्या रंगातील छापील साड्या, कॉटन व पॉलिस्टरमध्ये. महिला संपर्कासाठी प्रभावी.',
      hi: 'पार्टी रंगों में प्रिंटेड साड़ियाँ, कॉटन और पॉलिएस्टर में। महिला संपर्क के लिए प्रभावी।',
    },
    specs: { material: 'Cotton / Polyester', print: 'Digital / Block', sizes: '5.5 m + blouse piece', delivery: '7–10 days' },
  },
  {
    id: 'campaign-tshirts', model: 'tshirt', order: 4, featured: true, active: true,
    price: 120, minOrder: 50, colors: ['#FFFFFF', '#FF6B00', '#138808', '#111827'],
    tiers: [{ min: 200, price: 110 }, { min: 1000, price: 99 }], stock: null, lowStockAt: 100, hsn: '6109', gstRate: 5,
    images: ['/img/tshirt.webp'],
    name: { en: 'Campaign T-Shirts', mr: 'प्रचार टी-शर्ट', hi: 'प्रचार टी-शर्ट' },
    desc: {
      en: '100% cotton or dri-fit T-shirts with logo, slogan or candidate photo for volunteers.',
      mr: 'कार्यकर्त्यांसाठी लोगो, घोषवाक्य किंवा उमेदवाराचा फोटो असलेले कॉटन/ड्राय-फिट टी-शर्ट.',
      hi: 'कार्यकर्ताओं के लिए लोगो, नारा या उम्मीदवार फोटो वाली कॉटन/ड्राई-फिट टी-शर्ट।',
    },
    specs: { material: 'Cotton / Dri-fit', print: 'Screen / DTF', sizes: 'S – XXL', delivery: '4–6 days' },
  },
  {
    id: 'campaign-badges', model: 'badge', order: 5, featured: false, active: true,
    price: 8, minOrder: 200, colors: ['#F2BF3C', '#C0C0C0', '#FF6B00'],
    tiers: [{ min: 1000, price: 6.5 }, { min: 5000, price: 5 }], stock: null, lowStockAt: 100, hsn: '8306', gstRate: 18,
    images: ['/img/badges.webp'],
    name: { en: 'Campaign Badges', mr: 'प्रचार बिल्ले', hi: 'प्रचार बैज' },
    desc: {
      en: 'Metal and plastic pin badges with full-colour print for workers and supporters.',
      mr: 'कार्यकर्ते व समर्थकांसाठी रंगीत छपाईचे धातू व प्लास्टिक बिल्ले.',
      hi: 'कार्यकर्ताओं और समर्थकों के लिए रंगीन प्रिंट वाले धातु व प्लास्टिक बैज।',
    },
    specs: { material: 'Metal / Plastic', print: 'Digital, glossy', sizes: '44 mm / 58 mm', delivery: '2–3 days' },
  },
  {
    id: 'flex-banners', model: 'banner', order: 6, featured: false, active: true,
    price: 12, minOrder: 1, unit: 'sqft', colors: ['#FF6B00', '#1E40AF', '#138808'],
    tiers: [{ min: 500, price: 10 }], stock: null, lowStockAt: 100, hsn: '4911', gstRate: 18,
    images: ['/img/banners.webp'],
    name: { en: 'Flex Banners & LD Foam', mr: 'फ्लेक्स बॅनर व एलडी फोम', hi: 'फ्लेक्स बैनर और एलडी फोम' },
    desc: {
      en: 'Large-format flex banners and LD foam boards in any size, with eyelets. Price per sq. ft.',
      mr: 'कोणत्याही आकारातील मोठे फ्लेक्स बॅनर व एलडी फोम बोर्ड. दर प्रति चौ. फूट.',
      hi: 'किसी भी साइज़ में बड़े फ्लेक्स बैनर और एलडी फोम बोर्ड। दर प्रति वर्ग फुट।',
    },
    specs: { material: 'Flex / LD foam', print: 'Large format', sizes: 'Any custom size', delivery: '1–2 days' },
  },
  {
    id: 'vinyl-stickers', model: 'sticker', order: 7, featured: false, active: true,
    price: 3, minOrder: 500, colors: ['#FF6B00', '#FFFFFF', '#138808'],
    tiers: [{ min: 2000, price: 2.2 }, { min: 10000, price: 1.6 }], stock: null, lowStockAt: 100, hsn: '4821', gstRate: 18,
    images: ['/img/stickers.webp'],
    name: { en: 'Vinyl Stickers', mr: 'व्हिनाइल स्टिकर', hi: 'विनाइल स्टिकर' },
    desc: {
      en: 'Weather-resistant, UV-laminated stickers for vehicles, walls and handouts. Any shape.',
      mr: 'गाड्या, भिंती व वाटपासाठी हवामान-प्रतिरोधक, UV-लॅमिनेटेड स्टिकर. कोणताही आकार.',
      hi: 'गाड़ियों, दीवारों और वितरण के लिए मौसम-रोधी, UV-लैमिनेटेड स्टिकर। कोई भी आकार।',
    },
    specs: { material: 'Vinyl / Paper', print: 'Digital + UV lamination', sizes: 'Custom die-cut', delivery: '2–3 days' },
  },
  {
    id: 'branded-mufflers', model: 'muffler', order: 8, featured: false, active: true,
    price: 45, minOrder: 100, colors: ['#FF6B00', '#138808', '#1E40AF', '#FFFFFF'],
    tiers: [{ min: 500, price: 40 }, { min: 2000, price: 36 }], stock: null, lowStockAt: 100, hsn: '6117', gstRate: 5,
    images: ['/img/muffler.webp'],
    name: { en: 'Branded Mufflers', mr: 'प्रचार मफलर / उपरणे', hi: 'प्रचार मफलर / गमछा' },
    desc: {
      en: 'Party-colour mufflers and stoles with printed logo — the rally favourite.',
      mr: 'पक्षाच्या रंगातील लोगो छापलेले मफलर व उपरणे — रॅलीत सर्वात लोकप्रिय.',
      hi: 'पार्टी रंगों में लोगो वाले मफलर और गमछे — रैलियों में सबसे लोकप्रिय।',
    },
    specs: { material: 'Polyester / Fleece', print: 'Screen / Sublimation', sizes: '150 × 25 cm', delivery: '3–5 days' },
  },
]

export const SEED_GALLERY = [
  { id: 'g1', url: '/img/banners.webp', caption: { en: 'Campaign banners', mr: 'प्रचार बॅनर', hi: 'प्रचार बैनर' }, order: 1 },
  { id: 'g2', url: '/img/stickers.webp', caption: { en: 'Complete printing solutions', mr: 'संपूर्ण छपाई सेवा', hi: 'संपूर्ण प्रिंटिंग सेवा' }, order: 2 },
  { id: 'g3', url: '/img/hero-bg.webp', caption: { en: 'Election material range', mr: 'निवडणूक साहित्य', hi: 'चुनाव सामग्री' }, order: 3 },
  { id: 'g4', url: '/img/flag.webp', caption: { en: 'Rally flags', mr: 'रॅली झेंडे', hi: 'रैली झंडे' }, order: 4 },
  { id: 'g5', url: '/img/badges.webp', caption: { en: 'Badges', mr: 'बिल्ले', hi: 'बैज' }, order: 5 },
  { id: 'g6', url: '/img/cap.webp', caption: { en: 'Printed caps', mr: 'छापील टोप्या', hi: 'प्रिंटेड टोपियाँ' }, order: 6 },
]

// Default GST % when a product has no gstRate set. Textile items ≤ ₹2,500 are usually 5%, printed items 18% —
// confirm the HSN codes and rates with your CA.
export const GST_RATE = 0.18
