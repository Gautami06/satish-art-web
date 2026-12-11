import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const en = {
  custom: {
    title: 'Customize your design', hint: 'Upload your logo, add a slogan — see it live in 3D.',
    logo: 'Logo', photo: 'Candidate photo', slogan: 'Slogan / name (e.g. Vote for Ramesh)', name: 'Candidate name',
    tagline: 'Tagline (e.g. Vikas ka sankalp)', text_color: 'Text colour', remove: 'Remove',
    saved: 'Design saved & added to cart', add: 'Add custom design to cart', custom: 'Custom design',
  },
  policy: { privacy: 'Privacy Policy', terms: 'Terms & Conditions', refund: 'Refund & Cancellation', shipping: 'Shipping & Delivery', updated: 'Last updated' },
  intro: { tag: 'Election materials since 1991', enter: 'Enter' },
  nav: { home: 'Home', products: 'Products', gallery: 'Gallery', track: 'Track Order', contact: 'Contact', cart: 'Cart', quote: 'Get Quote' },
  hero: {
    badge: 'Trusted campaign partner since 1991',
    title1: "Maharashtra's Premier", title2: 'Election Materials',
    sub: 'Caps, flags, sarees, banners and more — designed, printed and delivered for campaigns from gram panchayat to state elections.',
    cta_products: 'Explore Products', cta_quote: 'WhatsApp Quote', scroll: 'Scroll',
  },
  stats: { years: 'Years', products: 'Products', delivery: 'Maharashtra delivery', support: 'Election-season support' },
  about: {
    tag: 'Our Story', title: 'Three decades of campaign excellence',
    p1: 'Founded in 1991 in Kedgaon, Satish Art has powered election campaigns across Maharashtra with high-quality promotional materials.',
    p2: 'From local panchayat to state-level campaigns, we know what it takes to make an impression — reliable, affordable and always on time.',
    f1t: 'Premium, weatherproof prints', f1d: 'UV-resistant materials that last the whole campaign season.',
    f2t: 'Express delivery', f2d: 'Rush orders and dispatch anywhere in Maharashtra.',
    f3t: 'In-house design', f3d: 'Designs that match your party identity and local culture.',
    video: 'Campaign showcase',
  },
  products: {
    tag: 'What We Make', title: 'Premium election materials', sub: 'Everything your campaign needs — rotate the 3D preview, pick a colour, and order online.',
    view_all: 'View all products', from: 'from', per_piece: '/ piece', per_sqft: '/ sq. ft', min: 'Min. order',
    add: 'Add to cart', added: 'Added to cart', details: 'View details', preview3d: '3D preview', drag: 'Drag to rotate',
    color: 'Colour', qty: 'Quantity', specs: 'Specifications', material: 'Material', print: 'Print', sizes: 'Sizes', delivery: 'Delivery',
    bulk: 'Bulk pricing — order more, pay less per piece', stock_left: 'Only {{n}} left in stock', out: 'Out of stock', not_found: 'Product not found.', ask: 'Ask on WhatsApp', all: 'All products', gst_note: 'Prices exclude GST (5% on textiles, 18% on printed items). Final artwork is confirmed with you on WhatsApp.',
  },
  why: {
    tag: 'Why Choose Us', title: 'The Satish Art advantage',
    i1t: 'Lightning-fast turnaround', i1d: 'Rush orders accepted for the tightest campaign deadlines.',
    i2t: 'Quality guaranteed', i2d: 'Materials from trusted suppliers, built to last the season.',
    i3t: 'Bulk pricing', i3d: 'Competitive rates and better prices for larger quantities.',
    i4t: 'Custom design studio', i4d: 'Every item designed around your party identity.',
    i5t: 'All campaign levels', i5d: 'From gram panchayat to Vidhan Sabha and Lok Sabha.',
    i6t: 'Pan-Maharashtra delivery', i6d: 'Dispatch to every district, on time.',
  },
  process: {
    tag: 'How It Works', title: 'From idea to rally in 4 steps',
    s1t: 'Choose', s1d: 'Pick products and quantities online or on WhatsApp.',
    s2t: 'Design', s2d: 'Send your logo and slogan — we prepare the artwork.',
    s3t: 'Approve & pay', s3d: 'Approve the proof and pay securely online.',
    s4t: 'Print & deliver', s4d: 'We print and dispatch to your door.',
  },
  gallery: { tag: 'Our Work', title: 'Gallery', sub: 'A look at campaign materials we have produced.', empty: 'No photos yet.' },
  cta: { title: 'Ready to win your campaign?', sub: 'Get a free quote today — no commitment.', btn: 'Start on WhatsApp', rally: 'From Kedgaon to every corner of Maharashtra' },
  contact: {
    tag: 'Get In Touch', title: "Let's build your campaign together",
    call: 'Call us', email: 'Email us', visit: 'Visit / directions', whatsapp: 'WhatsApp', whatsapp_d: 'Instant quotes & quick orders',
    form_title: 'Request a quote', name: 'Your name', phone: 'Mobile number (10 digits)', emailf: 'Email', product: 'Product',
    any: 'Not sure / multiple', qty: 'Approx. quantity', message: 'Message (constituency, deadline, design details…)',
    send: 'Send enquiry', sending: 'Sending…', sent: 'Thank you! We will call you shortly.', error: 'Please enter your name and a valid 10-digit mobile number.',
    address: 'Swami Samarth Road, Kedgaon Station, Dist. Pune – 412203, Maharashtra',
  },
  cart: {
    title: 'Your cart', empty: 'Your cart is empty.', browse: 'Browse products', remove: 'Remove',
    subtotal: 'Subtotal', gst: 'GST', total: 'Total', checkout: 'Proceed to checkout', min_warn: 'Minimum order is {{n}}',
  },
  checkout: {
    title: 'Checkout', details: 'Delivery details', name: 'Full name', phone: 'Mobile number', email: 'Email',
    address: 'Address', city: 'City / Taluka', pincode: 'PIN code', gstin: 'GSTIN (optional)', notes: 'Design notes (logo, slogan, colours…)',
    pay_mode: 'Payment',
    pay_later: 'Confirm first, pay later', pay_later_d: 'We call you to confirm artwork and delivery, then share a payment link.',
    pay_upi: 'Pay by UPI', pay_upi_d: 'GPay, PhonePe, Paytm or any UPI app — scan the QR after placing the order. No extra charges.',
    success_upi: 'Now pay by UPI below and enter the transaction ID. We confirm your order as soon as the payment is verified.',
    upi_title: 'Pay by UPI', upi_scan: 'Scan this QR with any UPI app (GPay, PhonePe, Paytm, BHIM). The amount and order number fill in automatically.',
    upi_open: 'Pay with UPI app', upi_id: 'UPI ID', utr_label: 'After paying, enter the UPI transaction ID (UTR / Ref. no.)',
    utr_submit: 'Submit payment', utr_hint: 'Find the 12-digit UTR / reference number in your UPI app under the payment details.',
    utr_done: 'Payment details received. We will verify and confirm your order.', utr_error: 'Could not save. Please WhatsApp us the payment screenshot.',
    wa_send: 'Send order on WhatsApp',
    place: 'Place order', placing: 'Placing order…', summary: 'Order summary',
    success_title: 'Order received!', success_paid: 'Payment successful. We will contact you to finalise the artwork.',
    success_placed: 'We will call you shortly to confirm details and payment.', order_no: 'Your order number',
    track_it: 'Track this order', pay_failed: 'Payment was not completed. Your order is saved — you can pay later or contact us.',
    invalid: 'Please fill name, 10-digit mobile, address and 6-digit PIN code.', demo_pay: 'Demo mode: payment simulated.',
  },
  track: {
    title: 'Track your order', sub: 'Enter your order number and the mobile number used while ordering.',
    order_no: 'Order number (e.g. SA-261210-AB12)', phone: 'Mobile number', btn: 'Track', not_found: 'No order found. Please check the details.',
    placed_on: 'Placed on', utr_pending: 'Payment details received — being verified.',
  },
  status: {
    pending_payment: 'Awaiting payment', placed: 'Order placed', paid: 'Paid', confirmed: 'Confirmed',
    in_production: 'In production', dispatched: 'Dispatched', delivered: 'Delivered', cancelled: 'Cancelled',
  },
  footer: { desc: 'Premium election and promotional materials for campaigns across Maharashtra. Trusted since 1991.', quick: 'Quick links', contact: 'Contact', rights: 'All rights reserved.' },
  common: {
    loading: 'Loading…', back: 'Back', demo: 'Demo mode — sample data saved only in this browser. Connect Firebase (free) to go live.',
    call_now: 'Call now', whatsapp_us: 'WhatsApp us', lang: 'Language', install: 'Install app', staff_login: 'Owner / Staff login',
  },
}

const mr = {
  custom: {
    title: 'तुमचे डिझाइन तयार करा', hint: 'लोगो अपलोड करा, घोषवाक्य लिहा — 3D मध्ये लगेच पहा.',
    logo: 'लोगो', photo: 'उमेदवाराचा फोटो', slogan: 'घोषवाक्य / नाव (उदा. रमेश यांना मत द्या)', name: 'उमेदवाराचे नाव',
    tagline: 'टॅगलाइन (उदा. विकासाचा संकल्प)', text_color: 'मजकुराचा रंग', remove: 'काढा',
    saved: 'डिझाइन जतन करून कार्टमध्ये टाकले', add: 'कस्टम डिझाइन कार्टमध्ये टाका', custom: 'कस्टम डिझाइन',
  },
  policy: { privacy: 'गोपनीयता धोरण', terms: 'अटी व शर्ती', refund: 'परतावा व रद्द करणे', shipping: 'शिपिंग व डिलिव्हरी', updated: 'शेवटचा बदल' },
  intro: { tag: '१९९१ पासून निवडणूक साहित्य', enter: 'प्रवेश करा' },
  nav: { home: 'मुख्यपृष्ठ', products: 'उत्पादने', gallery: 'गॅलरी', track: 'ऑर्डर ट्रॅक', contact: 'संपर्क', cart: 'कार्ट', quote: 'कोटेशन मिळवा' },
  hero: {
    badge: '१९९१ पासून विश्वासू प्रचार भागीदार',
    title1: 'महाराष्ट्रातील अग्रगण्य', title2: 'निवडणूक साहित्य',
    sub: 'टोप्या, झेंडे, साड्या, बॅनर आणि बरेच काही — ग्रामपंचायतीपासून राज्य निवडणुकीपर्यंत डिझाइन, छपाई आणि डिलिव्हरी.',
    cta_products: 'उत्पादने पहा', cta_quote: 'WhatsApp कोटेशन', scroll: 'खाली स्क्रोल करा',
  },
  stats: { years: 'वर्षे', products: 'उत्पादने', delivery: 'महाराष्ट्रभर डिलिव्हरी', support: 'निवडणूक काळात सेवा' },
  about: {
    tag: 'आमची कहाणी', title: 'तीन दशकांची प्रचार परंपरा',
    p1: '१९९१ मध्ये केडगाव येथे स्थापन झालेल्या सतीश आर्टने दर्जेदार प्रचार साहित्याद्वारे महाराष्ट्रभरातील निवडणूक प्रचाराला बळ दिले आहे.',
    p2: 'स्थानिक पंचायतीपासून राज्यस्तरीय प्रचारापर्यंत — विश्वासार्ह, परवडणारे आणि नेहमी वेळेवर.',
    f1t: 'दर्जेदार, टिकाऊ छपाई', f1d: 'संपूर्ण प्रचार काळ टिकणारे UV-प्रतिरोधक साहित्य.',
    f2t: 'जलद डिलिव्हरी', f2d: 'तातडीच्या ऑर्डर आणि महाराष्ट्रभर पाठवणी.',
    f3t: 'स्वतःची डिझाइन टीम', f3d: 'पक्षाची ओळख व स्थानिक संस्कृतीला साजेसे डिझाइन.',
    video: 'प्रचार झलक',
  },
  products: {
    tag: 'आमची उत्पादने', title: 'दर्जेदार निवडणूक साहित्य', sub: 'प्रचारासाठी लागणारे सर्व काही — 3D मध्ये फिरवून पहा, रंग निवडा आणि ऑनलाइन ऑर्डर करा.',
    view_all: 'सर्व उत्पादने पहा', from: 'पासून', per_piece: '/ नग', per_sqft: '/ चौ. फूट', min: 'किमान ऑर्डर',
    add: 'कार्टमध्ये टाका', added: 'कार्टमध्ये टाकले', details: 'तपशील पहा', preview3d: '3D पूर्वदृश्य', drag: 'फिरवण्यासाठी ओढा',
    color: 'रंग', qty: 'संख्या', specs: 'तपशील', material: 'साहित्य', print: 'छपाई', sizes: 'आकार', delivery: 'डिलिव्हरी',
    bulk: 'घाऊक दर — जास्त ऑर्डर, कमी दर', stock_left: 'फक्त {{n}} शिल्लक', out: 'स्टॉक संपला', not_found: 'उत्पादन सापडले नाही.', ask: 'WhatsApp वर विचारा', all: 'सर्व उत्पादने', gst_note: 'किमतीत GST समाविष्ट नाही (कापड वस्तूंवर ५%, छापील वस्तूंवर १८%). अंतिम डिझाइन WhatsApp वर निश्चित केले जाईल.',
  },
  why: {
    tag: 'आम्हालाच का निवडावे', title: 'सतीश आर्टचे वैशिष्ट्य',
    i1t: 'अतिशय जलद काम', i1d: 'कमी वेळेतील प्रचार डेडलाइनसाठी तातडीच्या ऑर्डर स्वीकारल्या जातात.',
    i2t: 'दर्जाची हमी', i2d: 'विश्वासू पुरवठादारांचे, संपूर्ण हंगाम टिकणारे साहित्य.',
    i3t: 'घाऊक दर', i3d: 'स्पर्धात्मक दर आणि जास्त संख्येवर अधिक सवलत.',
    i4t: 'कस्टम डिझाइन स्टुडिओ', i4d: 'प्रत्येक वस्तू तुमच्या पक्षाच्या ओळखीनुसार.',
    i5t: 'सर्व स्तरांवरील प्रचार', i5d: 'ग्रामपंचायतीपासून विधानसभा व लोकसभेपर्यंत.',
    i6t: 'महाराष्ट्रभर डिलिव्हरी', i6d: 'प्रत्येक जिल्ह्यात, वेळेवर पाठवणी.',
  },
  process: {
    tag: 'प्रक्रिया', title: 'कल्पनेपासून रॅलीपर्यंत ४ टप्पे',
    s1t: 'निवडा', s1d: 'ऑनलाइन किंवा WhatsApp वर उत्पादने व संख्या निवडा.',
    s2t: 'डिझाइन', s2d: 'लोगो व घोषवाक्य पाठवा — आम्ही डिझाइन तयार करतो.',
    s3t: 'मंजुरी व पेमेंट', s3d: 'प्रूफ मंजूर करा आणि सुरक्षित ऑनलाइन पेमेंट करा.',
    s4t: 'छपाई व डिलिव्हरी', s4d: 'आम्ही छापून तुमच्या दारापर्यंत पोहोचवतो.',
  },
  gallery: { tag: 'आमचे काम', title: 'गॅलरी', sub: 'आम्ही तयार केलेल्या प्रचार साहित्याची झलक.', empty: 'अद्याप फोटो नाहीत.' },
  cta: { title: 'प्रचार जिंकण्यासाठी तयार?', sub: 'आजच मोफत कोटेशन मिळवा — कोणतेही बंधन नाही.', btn: 'WhatsApp वर सुरू करा', rally: 'केडगावपासून महाराष्ट्राच्या कानाकोपऱ्यापर्यंत' },
  contact: {
    tag: 'संपर्क करा', title: 'चला, तुमचा प्रचार एकत्र उभारूया',
    call: 'फोन करा', email: 'ईमेल करा', visit: 'भेट द्या / दिशा', whatsapp: 'WhatsApp', whatsapp_d: 'त्वरित कोटेशन व ऑर्डर',
    form_title: 'कोटेशनची विनंती', name: 'तुमचे नाव', phone: 'मोबाइल नंबर (१० अंकी)', emailf: 'ईमेल', product: 'उत्पादन',
    any: 'निश्चित नाही / अनेक', qty: 'अंदाजे संख्या', message: 'संदेश (मतदारसंघ, डेडलाइन, डिझाइन तपशील…)',
    send: 'चौकशी पाठवा', sending: 'पाठवत आहे…', sent: 'धन्यवाद! आम्ही लवकरच फोन करू.', error: 'कृपया नाव आणि योग्य १० अंकी मोबाइल नंबर टाका.',
    address: 'स्वामी समर्थ रोड, केडगाव स्टेशन, जि. पुणे – ४१२२०३, महाराष्ट्र',
  },
  cart: {
    title: 'तुमची कार्ट', empty: 'तुमची कार्ट रिकामी आहे.', browse: 'उत्पादने पहा', remove: 'काढा',
    subtotal: 'उप-एकूण', gst: 'GST', total: 'एकूण', checkout: 'चेकआउट करा', min_warn: 'किमान ऑर्डर {{n}}',
  },
  checkout: {
    title: 'चेकआउट', details: 'डिलिव्हरी तपशील', name: 'पूर्ण नाव', phone: 'मोबाइल नंबर', email: 'ईमेल',
    address: 'पत्ता', city: 'शहर / तालुका', pincode: 'पिन कोड', gstin: 'GSTIN (ऐच्छिक)', notes: 'डिझाइन तपशील (लोगो, घोषवाक्य, रंग…)',
    pay_mode: 'पेमेंट',
    pay_later: 'आधी खात्री, नंतर पेमेंट', pay_later_d: 'डिझाइन व डिलिव्हरी निश्चित करण्यासाठी आम्ही फोन करू, नंतर पेमेंट लिंक पाठवू.',
    pay_upi: 'UPI ने पेमेंट', pay_upi_d: 'GPay, PhonePe, Paytm किंवा कोणतेही UPI ॲप — ऑर्डर दिल्यानंतर QR स्कॅन करा. कोणतेही अतिरिक्त शुल्क नाही.',
    success_upi: 'आता खाली UPI ने पेमेंट करा आणि व्यवहार क्रमांक टाका. पेमेंट तपासताच आम्ही ऑर्डर निश्चित करू.',
    upi_title: 'UPI ने पेमेंट करा', upi_scan: 'कोणत्याही UPI ॲपने (GPay, PhonePe, Paytm, BHIM) हा QR स्कॅन करा. रक्कम व ऑर्डर क्रमांक आपोआप भरले जातात.',
    upi_open: 'UPI ॲपने पेमेंट करा', upi_id: 'UPI आयडी', utr_label: 'पेमेंटनंतर UPI व्यवहार क्रमांक (UTR / Ref. no.) टाका',
    utr_submit: 'पेमेंट माहिती पाठवा', utr_hint: '१२ अंकी UTR / संदर्भ क्रमांक तुमच्या UPI ॲपमध्ये पेमेंट तपशिलात मिळेल.',
    utr_done: 'पेमेंट माहिती मिळाली. तपासून आम्ही ऑर्डर निश्चित करू.', utr_error: 'जतन झाले नाही. कृपया पेमेंटचा स्क्रीनशॉट WhatsApp करा.',
    wa_send: 'ऑर्डर WhatsApp वर पाठवा',
    place: 'ऑर्डर द्या', placing: 'ऑर्डर देत आहे…', summary: 'ऑर्डर सारांश',
    success_title: 'ऑर्डर मिळाली!', success_paid: 'पेमेंट यशस्वी. डिझाइन निश्चित करण्यासाठी आम्ही संपर्क करू.',
    success_placed: 'तपशील व पेमेंट निश्चित करण्यासाठी आम्ही लवकरच फोन करू.', order_no: 'तुमचा ऑर्डर क्रमांक',
    track_it: 'ही ऑर्डर ट्रॅक करा', pay_failed: 'पेमेंट पूर्ण झाले नाही. ऑर्डर जतन आहे — नंतर पेमेंट करा किंवा संपर्क करा.',
    invalid: 'कृपया नाव, १० अंकी मोबाइल, पत्ता आणि ६ अंकी पिन कोड भरा.', demo_pay: 'डेमो मोड: पेमेंट केवळ नमुना.',
  },
  track: {
    title: 'ऑर्डर ट्रॅक करा', sub: 'ऑर्डर क्रमांक आणि ऑर्डर करताना दिलेला मोबाइल नंबर टाका.',
    order_no: 'ऑर्डर क्रमांक (उदा. SA-261210-AB12)', phone: 'मोबाइल नंबर', btn: 'ट्रॅक करा', not_found: 'ऑर्डर सापडली नाही. कृपया तपशील तपासा.',
    placed_on: 'ऑर्डर दिनांक', utr_pending: 'पेमेंट माहिती मिळाली — तपासणी सुरू आहे.',
  },
  status: {
    pending_payment: 'पेमेंट बाकी', placed: 'ऑर्डर दिली', paid: 'पेमेंट झाले', confirmed: 'निश्चित',
    in_production: 'छपाई सुरू', dispatched: 'पाठवली', delivered: 'पोहोचली', cancelled: 'रद्द',
  },
  footer: { desc: 'महाराष्ट्रभरातील प्रचारासाठी दर्जेदार निवडणूक व प्रचार साहित्य. १९९१ पासून विश्वासार्ह.', quick: 'महत्त्वाच्या लिंक', contact: 'संपर्क', rights: 'सर्व हक्क राखीव.' },
  common: {
    loading: 'लोड होत आहे…', back: 'मागे', demo: 'डेमो मोड — नमुना माहिती, नमुना पेमेंट. लाइव्ह करण्यासाठी Firebase जोडा.',
    call_now: 'आत्ता फोन करा', whatsapp_us: 'WhatsApp करा', lang: 'भाषा', install: 'ॲप इन्स्टॉल करा', staff_login: 'मालक / कर्मचारी लॉगिन',
  },
}

const hi = {
  custom: {
    title: 'अपना डिज़ाइन बनाएँ', hint: 'लोगो अपलोड करें, नारा लिखें — 3D में तुरंत देखें।',
    logo: 'लोगो', photo: 'उम्मीदवार की फोटो', slogan: 'नारा / नाम (जैसे रमेश को वोट दें)', name: 'उम्मीदवार का नाम',
    tagline: 'टैगलाइन (जैसे विकास का संकल्प)', text_color: 'टेक्स्ट का रंग', remove: 'हटाएँ',
    saved: 'डिज़ाइन सेव होकर कार्ट में जुड़ गया', add: 'कस्टम डिज़ाइन कार्ट में डालें', custom: 'कस्टम डिज़ाइन',
  },
  policy: { privacy: 'गोपनीयता नीति', terms: 'नियम व शर्तें', refund: 'रिफंड व रद्दीकरण', shipping: 'शिपिंग व डिलीवरी', updated: 'अंतिम अपडेट' },
  intro: { tag: '1991 से चुनाव सामग्री', enter: 'प्रवेश करें' },
  nav: { home: 'होम', products: 'उत्पाद', gallery: 'गैलरी', track: 'ऑर्डर ट्रैक', contact: 'संपर्क', cart: 'कार्ट', quote: 'कोटेशन पाएँ' },
  hero: {
    badge: '1991 से भरोसेमंद प्रचार साथी',
    title1: 'महाराष्ट्र की अग्रणी', title2: 'चुनाव सामग्री',
    sub: 'टोपियाँ, झंडे, साड़ियाँ, बैनर और भी बहुत कुछ — ग्राम पंचायत से राज्य चुनाव तक डिज़ाइन, प्रिंट और डिलीवरी।',
    cta_products: 'उत्पाद देखें', cta_quote: 'WhatsApp कोटेशन', scroll: 'नीचे स्क्रॉल करें',
  },
  stats: { years: 'वर्ष', products: 'उत्पाद', delivery: 'महाराष्ट्र भर डिलीवरी', support: 'चुनाव के समय सेवा' },
  about: {
    tag: 'हमारी कहानी', title: 'तीन दशकों की प्रचार उत्कृष्टता',
    p1: '1991 में केडगाँव में स्थापित सतीश आर्ट ने उच्च गुणवत्ता की प्रचार सामग्री से पूरे महाराष्ट्र में चुनाव प्रचार को ताकत दी है।',
    p2: 'स्थानीय पंचायत से राज्य स्तर तक — भरोसेमंद, किफ़ायती और हमेशा समय पर।',
    f1t: 'प्रीमियम, मौसम-रोधी प्रिंट', f1d: 'पूरे प्रचार सीज़न टिकने वाली UV-प्रतिरोधी सामग्री।',
    f2t: 'तेज़ डिलीवरी', f2d: 'अर्जेंट ऑर्डर और पूरे महाराष्ट्र में डिस्पैच।',
    f3t: 'इन-हाउस डिज़ाइन', f3d: 'पार्टी की पहचान और स्थानीय संस्कृति के अनुसार डिज़ाइन।',
    video: 'प्रचार झलक',
  },
  products: {
    tag: 'हमारे उत्पाद', title: 'प्रीमियम चुनाव सामग्री', sub: 'प्रचार की हर ज़रूरत — 3D में घुमाकर देखें, रंग चुनें और ऑनलाइन ऑर्डर करें।',
    view_all: 'सभी उत्पाद देखें', from: 'से', per_piece: '/ पीस', per_sqft: '/ वर्ग फुट', min: 'न्यूनतम ऑर्डर',
    add: 'कार्ट में डालें', added: 'कार्ट में डाला गया', details: 'विवरण देखें', preview3d: '3D प्रीव्यू', drag: 'घुमाने के लिए खींचें',
    color: 'रंग', qty: 'मात्रा', specs: 'विवरण', material: 'सामग्री', print: 'प्रिंट', sizes: 'साइज़', delivery: 'डिलीवरी',
    bulk: 'थोक दाम — ज़्यादा ऑर्डर, कम दाम', stock_left: 'सिर्फ़ {{n}} बचे हैं', out: 'स्टॉक खत्म', not_found: 'उत्पाद नहीं मिला।', ask: 'WhatsApp पर पूछें', all: 'सभी उत्पाद', gst_note: 'कीमतों में GST शामिल नहीं है (कपड़े पर 5%, प्रिंटेड सामान पर 18%)। अंतिम डिज़ाइन WhatsApp पर तय होगा।',
  },
  why: {
    tag: 'हमें क्यों चुनें', title: 'सतीश आर्ट की खासियत',
    i1t: 'बेहद तेज़ काम', i1d: 'सबसे कम समय की प्रचार डेडलाइन के लिए अर्जेंट ऑर्डर।',
    i2t: 'गुणवत्ता की गारंटी', i2d: 'भरोसेमंद सप्लायरों की, पूरे सीज़न टिकने वाली सामग्री।',
    i3t: 'थोक दाम', i3d: 'प्रतिस्पर्धी दरें और बड़ी मात्रा पर बेहतर कीमत।',
    i4t: 'कस्टम डिज़ाइन स्टूडियो', i4d: 'हर चीज़ आपकी पार्टी की पहचान के अनुसार।',
    i5t: 'हर स्तर का प्रचार', i5d: 'ग्राम पंचायत से विधानसभा और लोकसभा तक।',
    i6t: 'पूरे महाराष्ट्र में डिलीवरी', i6d: 'हर ज़िले में, समय पर डिस्पैच।',
  },
  process: {
    tag: 'प्रक्रिया', title: 'विचार से रैली तक 4 कदम',
    s1t: 'चुनें', s1d: 'ऑनलाइन या WhatsApp पर उत्पाद और मात्रा चुनें।',
    s2t: 'डिज़ाइन', s2d: 'लोगो और नारा भेजें — हम डिज़ाइन तैयार करते हैं।',
    s3t: 'मंज़ूरी व भुगतान', s3d: 'प्रूफ मंज़ूर करें और सुरक्षित ऑनलाइन भुगतान करें।',
    s4t: 'प्रिंट व डिलीवरी', s4d: 'हम प्रिंट करके आपके दरवाज़े तक पहुँचाते हैं।',
  },
  gallery: { tag: 'हमारा काम', title: 'गैलरी', sub: 'हमारे द्वारा बनाई गई प्रचार सामग्री की झलक।', empty: 'अभी कोई फोटो नहीं।' },
  cta: { title: 'प्रचार जीतने के लिए तैयार?', sub: 'आज ही मुफ़्त कोटेशन पाएँ — कोई बाध्यता नहीं।', btn: 'WhatsApp पर शुरू करें', rally: 'केडगाँव से महाराष्ट्र के हर कोने तक' },
  contact: {
    tag: 'संपर्क करें', title: 'आइए, आपका प्रचार साथ मिलकर बनाएँ',
    call: 'कॉल करें', email: 'ईमेल करें', visit: 'आएँ / दिशा', whatsapp: 'WhatsApp', whatsapp_d: 'तुरंत कोटेशन और ऑर्डर',
    form_title: 'कोटेशन का अनुरोध', name: 'आपका नाम', phone: 'मोबाइल नंबर (10 अंक)', emailf: 'ईमेल', product: 'उत्पाद',
    any: 'तय नहीं / कई', qty: 'अनुमानित मात्रा', message: 'संदेश (क्षेत्र, डेडलाइन, डिज़ाइन विवरण…)',
    send: 'पूछताछ भेजें', sending: 'भेज रहे हैं…', sent: 'धन्यवाद! हम जल्द ही कॉल करेंगे।', error: 'कृपया नाम और सही 10 अंकों का मोबाइल नंबर डालें।',
    address: 'स्वामी समर्थ रोड, केडगाँव स्टेशन, ज़िला पुणे – 412203, महाराष्ट्र',
  },
  cart: {
    title: 'आपकी कार्ट', empty: 'आपकी कार्ट खाली है।', browse: 'उत्पाद देखें', remove: 'हटाएँ',
    subtotal: 'उप-योग', gst: 'GST', total: 'कुल', checkout: 'चेकआउट करें', min_warn: 'न्यूनतम ऑर्डर {{n}}',
  },
  checkout: {
    title: 'चेकआउट', details: 'डिलीवरी विवरण', name: 'पूरा नाम', phone: 'मोबाइल नंबर', email: 'ईमेल',
    address: 'पता', city: 'शहर / तालुका', pincode: 'पिन कोड', gstin: 'GSTIN (वैकल्पिक)', notes: 'डिज़ाइन विवरण (लोगो, नारा, रंग…)',
    pay_mode: 'भुगतान',
    pay_later: 'पहले पुष्टि, बाद में भुगतान', pay_later_d: 'डिज़ाइन और डिलीवरी तय करने के लिए हम कॉल करेंगे, फिर भुगतान लिंक भेजेंगे।',
    pay_upi: 'UPI से भुगतान', pay_upi_d: 'GPay, PhonePe, Paytm या कोई भी UPI ऐप — ऑर्डर के बाद QR स्कैन करें। कोई अतिरिक्त शुल्क नहीं।',
    success_upi: 'अब नीचे UPI से भुगतान करें और ट्रांज़ैक्शन ID डालें। भुगतान जाँचते ही हम ऑर्डर कन्फर्म करेंगे।',
    upi_title: 'UPI से भुगतान करें', upi_scan: 'किसी भी UPI ऐप (GPay, PhonePe, Paytm, BHIM) से यह QR स्कैन करें। राशि और ऑर्डर नंबर अपने-आप भर जाते हैं।',
    upi_open: 'UPI ऐप से भुगतान करें', upi_id: 'UPI ID', utr_label: 'भुगतान के बाद UPI ट्रांज़ैक्शन ID (UTR / Ref. no.) डालें',
    utr_submit: 'भुगतान जानकारी भेजें', utr_hint: '12 अंकों का UTR / रेफ़रेंस नंबर आपके UPI ऐप में भुगतान विवरण में मिलेगा।',
    utr_done: 'भुगतान जानकारी मिल गई। जाँच कर हम ऑर्डर कन्फर्म करेंगे।', utr_error: 'सेव नहीं हुआ। कृपया भुगतान का स्क्रीनशॉट WhatsApp करें।',
    wa_send: 'ऑर्डर WhatsApp पर भेजें',
    place: 'ऑर्डर करें', placing: 'ऑर्डर हो रहा है…', summary: 'ऑर्डर सारांश',
    success_title: 'ऑर्डर मिल गया!', success_paid: 'भुगतान सफल। डिज़ाइन तय करने के लिए हम संपर्क करेंगे।',
    success_placed: 'विवरण और भुगतान तय करने के लिए हम जल्द ही कॉल करेंगे।', order_no: 'आपका ऑर्डर नंबर',
    track_it: 'यह ऑर्डर ट्रैक करें', pay_failed: 'भुगतान पूरा नहीं हुआ। ऑर्डर सेव है — बाद में भुगतान करें या संपर्क करें।',
    invalid: 'कृपया नाम, 10 अंकों का मोबाइल, पता और 6 अंकों का पिन कोड भरें।', demo_pay: 'डेमो मोड: भुगतान केवल नमूना।',
  },
  track: {
    title: 'ऑर्डर ट्रैक करें', sub: 'ऑर्डर नंबर और ऑर्डर करते समय दिया गया मोबाइल नंबर डालें।',
    order_no: 'ऑर्डर नंबर (जैसे SA-261210-AB12)', phone: 'मोबाइल नंबर', btn: 'ट्रैक करें', not_found: 'ऑर्डर नहीं मिला। कृपया विवरण जाँचें।',
    placed_on: 'ऑर्डर की तारीख', utr_pending: 'भुगतान जानकारी मिली — जाँच जारी है।',
  },
  status: {
    pending_payment: 'भुगतान बाकी', placed: 'ऑर्डर हुआ', paid: 'भुगतान हुआ', confirmed: 'पुष्टि हुई',
    in_production: 'प्रिंटिंग जारी', dispatched: 'भेजा गया', delivered: 'पहुँच गया', cancelled: 'रद्द',
  },
  footer: { desc: 'पूरे महाराष्ट्र के प्रचार के लिए प्रीमियम चुनाव और प्रचार सामग्री। 1991 से भरोसेमंद।', quick: 'मुख्य लिंक', contact: 'संपर्क', rights: 'सर्वाधिकार सुरक्षित।' },
  common: {
    loading: 'लोड हो रहा है…', back: 'वापस', demo: 'डेमो मोड — नमूना डेटा, नमूना भुगतान। लाइव करने के लिए Firebase जोड़ें।',
    call_now: 'अभी कॉल करें', whatsapp_us: 'WhatsApp करें', lang: 'भाषा', install: 'ऐप इंस्टॉल करें', staff_login: 'मालिक / स्टाफ लॉगिन',
  },
}

const saved = (() => { try { return localStorage.getItem('sa_lang') } catch { return null } })()

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, mr: { translation: mr }, hi: { translation: hi } },
  lng: saved || 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (l) => {
  try { localStorage.setItem('sa_lang', l) } catch { /* ignore */ }
  document.documentElement.lang = l
})
document.documentElement.lang = i18n.language

export const LANGS = [
  { code: 'en', label: 'EN' },
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिंदी' },
]

/** Pick the right language from a {en, mr, hi} object stored in the database. */
export const tr = (obj, lng) => (obj && (obj[lng] || obj.en)) || ''

export default i18n
