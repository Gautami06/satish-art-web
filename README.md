# Satish Art — Website, Shop and Admin Panel

A business website for **Satish Art** (election materials, Kedgaon, Pune — since 1991).
It has 3D scenes, online ordering with Razorpay, an admin panel, and English, मराठी and हिंदी.

**Stack:** React 19 + Vite · Three.js (React Three Fiber) · Framer Motion · Firebase (Firestore, Auth, Storage, Hosting, Cloud Functions) · Razorpay

---

## Features

| Area | What it does |
|---|---|
| **Intro** | A short intro plays on the first visit: the logo and letters appear, then a split curtain opens onto the site. It plays once per session and is skipped for users who reduce motion in their settings. |
| **Live design customizer** | On each product, customers upload their logo or a candidate photo and type a slogan, name or tagline, then pick the text colour. The design appears instantly on the 3D cap, flag, T-shirt, saree, banner, badge, sticker or muffler. A mockup, the logo and the photo are saved with the order, and the admin can open them. |
| **3D** | The real **Satish Art logo is built in 3D**: the fanned CMYK cards with the S swoosh, on a glossy wordmark plaque. It turns gently and follows the mouse. Caps, T-shirts, sarees, mufflers and badges printed with the Satish Art logo float around it in a premium palette (ivory, maroon, navy, gold). A glow effect is added on desktop. | A flag waves in the wind, and caps, badges, T-shirts and stickers float around. The camera moves as you scroll and follows the mouse. Each product has its own 3D preview that you can rotate and recolour. |
| **Shop** | Product catalogue, **bulk price tiers** (e.g. 500+ pieces at ₹31), minimum-order checks, optional **stock tracking**, a **GST rate per product** (5% for textiles, 18% for printed items), cart and checkout. Confetti plays when an order succeeds. Customers either **pay online with Razorpay** (UPI, cards, net-banking) or choose **confirm first, pay later**. |
| **Order tracking** | Customers look up their order with the order number and mobile number. They see a status timeline. |
| **Quote form** | Enquiries are saved in Firestore. You can get an optional e-mail alert for each new one. |
| **Gallery** | Photo grid with a lightbox; the admin uploads the photos. |
| **Business tools** | **GST tax invoice PDF** with sequential numbering per financial year (SA/2026-27/0001), CGST+SGST or IGST worked out automatically, HSN codes and the amount in words. Also: sales charts, low-stock alerts, order search, **CSV export** (opens in Excel), a **Settings** page (GSTIN, bank, UPI), **WhatsApp status messages ready to send in the customer's language**, and new-order alerts sent to your own WhatsApp. |
| **Policies** | Privacy, Terms, Refund/Cancellation and Shipping pages (Razorpay requires these for live payments). **The text is a template, so have your CA or lawyer review it.** |
| **PWA** | The site can be installed as an app on phones and desktops ("Install app" in the footer). It keeps working offline for pages already visited and caches images. |
| **SEO** | `sitemap.xml` and `robots.txt` are created on every build, and every page has its own title. |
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

## Put it live on GitHub Pages (free; the link works for anyone)
1. Create a new repository on github.com, e.g. `satish-art-web`. You can make it Public.
2. Push the code:
```bash
git remote add origin https://github.com/<your-username>/satish-art-web.git
git push -u origin main
```
3. In the repo, open **Settings → Pages → Source** and choose **GitHub Actions**.
4. Wait 2–3 minutes. Check the **Actions** tab for a green tick. The site is then live at `https://<your-username>.github.io/satish-art-web/`
5. Every `git push` after this updates the site automatically.

Without Firebase secrets, the GitHub Pages site runs in **demo mode**. Data is saved only in each visitor's own browser, which is good for a portfolio or demo. To make it a real shop, do the Firebase steps below. Then add each `VITE_FIREBASE_*` value as a repository secret (**Settings → Secrets and variables → Actions**). Also add `<your-username>.github.io` under Firebase → Authentication → Settings → **Authorized domains**.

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
4. Copy `functions/.env.example` to `functions/.env` and fill it in:
```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
ADMIN_EMAIL=satishart123@gmail.com
ALERT_WHATSAPP=91XXXXXXXXXX     # optional: WhatsApp alert for each new order or enquiry
CALLMEBOT_APIKEY=xxxxxx         # get it free at callmebot.com (send the activation message from your phone)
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
- Open `/admin` and log in. On the Dashboard, click **Load sample products**, then edit prices, tiers, GST % and HSN codes, and upload real photos.
- **Admin → Settings:** enter your GSTIN, address and bank/UPI details. These are printed on invoices.
- Put `VITE_SITE_URL=https://your-domain` in `.env` so `sitemap.xml` uses the right address. Then submit `https://your-domain/sitemap.xml` in Google Search Console.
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
- **GST rate and HSN code:** set per product in the admin panel. The default for products without a rate is in `src/data/seed.js` **and** `functions/index.js`; keep the two the same.
- **Policy text:** `src/pages/Policy.jsx`
- **Prices, products, photos:** the admin panel (no code needed)

## Before launch
- [ ] Real prices and minimum quantities for every product
- [ ] Real product photos (at least 800×800) and gallery photos of past work
- [ ] A native speaker checks the Marathi and Hindi text
- [ ] Test an order end-to-end in Razorpay **test mode**, then switch to live
- [ ] Have the policy pages and the GST rates and HSN codes reviewed by your CA
- [ ] Enter your GSTIN and bank details in Admin → Settings
