# Satish Art — Website, Shop and Admin Panel

A business website for **Satish Art** (election materials, Kedgaon, Pune — since 1991).
It has 3D scenes, online ordering with Razorpay, an admin panel, and English, मराठी and हिंदी.

**Stack:** React 19 + Vite · Three.js (React Three Fiber) · Framer Motion · Firebase (Firestore, Auth, Storage, Hosting, Cloud Functions) · Razorpay

---

## Features

| Area | What it does |
|---|---|
| **3D** | A 3D scene sits behind every page. A flag waves in the wind, and caps, badges, T-shirts and stickers float around. The camera moves as you scroll and follows the mouse. Each product has its own 3D preview that you can rotate and recolour. |
| **Shop** | Product catalogue, minimum-order checks, cart, GST total, checkout. Customers either **pay online with Razorpay** (UPI, cards, net-banking) or choose **confirm first, pay later**. |
| **Order tracking** | Customers look up their order with the order number and mobile number. They see a status timeline. |
| **Quote form** | Enquiries are saved in Firestore. You can get an optional e-mail alert for each new one. |
| **Gallery** | Photo grid with a lightbox; the admin uploads the photos. |
| **Admin panel** (`/admin`) | Dashboard; add, edit and delete products in 3 languages with photo upload and 3D model and colour choice; gallery manager; enquiries with call and WhatsApp buttons; orders with status updates (customers see these when they track). |
| **Languages** | English, Marathi and Hindi switch on every page; the choice is remembered. |
| **Security** | Prices are recalculated on the server. Payment signatures are verified with HMAC, with a Razorpay webhook as backup. Firestore and Storage rules are locked down, and only admins can write. |
| **Speed** | Fonts are self-hosted and pages are code-split. 3D quality adapts to the device. The 3D scene pauses when the tab is hidden. Reduced motion is supported. |
| **SEO** | Meta and Open Graph tags, LocalBusiness structured data, and sensible cache headers. |

## Run it locally (demo mode, no setup)

```bash
npm install
npm run dev            # http://localhost:5173  ·  admin: http://localhost:5173/admin
```
Without a `.env` file the site runs in **demo mode**. It uses sample products, payments are simulated, and data is saved only in your browser. Any email and password works for the admin login.

---

## Go live on Firebase (about 30 minutes)

### 1. Create the Firebase project
1. Go to https://console.firebase.google.com, choose **Add project**, and name it `satish-art`. Analytics is optional.
2. **Build → Firestore Database → Create** → production mode → region **asia-south1 (Mumbai)**.
3. **Build → Storage → Get started** → same region.
4. **Build → Authentication → Get started → Email/Password → Enable**.
5. **Upgrade to the Blaze plan** (bottom-left). Cloud Functions need it. The free tier covers a small business; set a **budget alert** of about ₹500 under *Usage and billing*.
6. **Project settings → Your apps → Web (</>)** → register the app → copy the config values.

### 2. Configure
```bash
cp .env.example .env          # paste the Firebase web config values
cp .firebaserc.example .firebaserc   # set your project id
npm install -g firebase-tools
firebase login
cd functions && npm install && cd ..
```

### 3. Razorpay (online payments)
1. Create an account at https://dashboard.razorpay.com and complete KYC.
2. **Settings → API Keys** → generate a key. Use *Test mode* first.
3. Store the keys in Firebase. They are never stored in the code:
```bash
firebase functions:secrets:set RAZORPAY_KEY_SECRET      # paste the key secret
firebase functions:secrets:set RAZORPAY_WEBHOOK_SECRET  # any long random string (used in step 5)
```
4. Create `functions/.env` containing:
```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
ADMIN_EMAIL=satishart123@gmail.com
```
You can skip Razorpay at first. Customers can still use **pay later**, and online payment will show a friendly message.

### 4. Deploy
```bash
npm run deploy        # builds the site and deploys hosting, rules, indexes and functions
```
Your site is live at `https://<project-id>.web.app`.

### 5. After the first deploy
- **Razorpay webhook:** Razorpay Dashboard → Webhooks → Add.
  - URL: `https://asia-south1-<project-id>.cloudfunctions.net/razorpayWebhook`
  - Secret: the same value as `RAZORPAY_WEBHOOK_SECRET`
  - Events: `payment.captured` and `order.paid`
- **Create the admin user:**
  1. Authentication → Users → **Add user** (email and password).
  2. Copy the user's **UID**.
  3. Firestore → **Start collection** `admins` → Document ID = that UID → add any field, e.g. `role: "owner"`.
- Open `/admin` and log in. On the Dashboard, click **Load sample products**, then edit prices and upload real photos.
- **Optional e-mail alerts:** install the Firebase extension **Trigger Email from Firestore** with collection `mail` and your SMTP details (e.g. a Gmail app password).
- **Custom domain:** Hosting → Add custom domain (e.g. `satishart.in`) and follow the DNS steps. SSL is free.
- **Go live with payments:** switch the Razorpay keys to *Live mode*, update the secret and `RAZORPAY_KEY_ID`, then run `firebase deploy --only functions`.

---

## Project structure
```
src/
  three/          3D: BackgroundScene (scroll-driven), ProductViewer, procedural models & textures
  pages/          Home, Products, ProductDetail, Cart, Checkout, Track, Gallery, Contact
  admin/          Admin panel (dashboard, products, gallery, enquiries, orders)
  lib/api.js      All data access (Firebase or demo mode)
  lib/firebase.js Firebase init + business contact details
  i18n.js         English / Marathi / Hindi text
  data/seed.js    Sample catalogue (also used by "Load sample products")
functions/        Cloud Functions: createOrder, verifyPayment, razorpayWebhook, trackOrder, adminUpdateOrder
firestore.rules   Database security rules
storage.rules     Photo upload rules
```

## Common edits
- **Phone, email, address:** `src/lib/firebase.js` (`BUSINESS`) and the `contact.address` text in `src/i18n.js`
- **Text in any language:** `src/i18n.js`
- **GST rate:** `src/data/seed.js` **and** `functions/index.js` (keep both the same)
- **Prices, products, photos:** the admin panel (no code needed)

## Before launch
- [ ] Real prices and minimum quantities for every product
- [ ] Real product photos (at least 800×800) and gallery photos of past work
- [ ] A native speaker checks the Marathi and Hindi text
- [ ] Test an order end-to-end in Razorpay **test mode**, then switch to live
- [ ] Add pages for privacy policy, terms, and refund/cancellation policy (Razorpay requires these for live mode)
