# Satish Art — Website, Shop and Admin Panel

A business website for **Satish Art** (election materials, Kedgaon, Pune — since 1991).
It has 3D scenes, online ordering with direct UPI payment, an admin panel, and English, मराठी and हिंदी.

**Stack (100% free):** React 19 + Vite · Three.js (React Three Fiber) · Framer Motion · Firebase Spark plan (Firestore + Auth) · GitHub Pages · direct UPI payments

---

## Features

| Area | What it does |
|---|---|
| **Intro** | A short intro plays on the first visit: the logo and letters appear, then a split curtain opens onto the site. It plays once per session and is skipped for users who reduce motion in their settings. |
| **Live design customizer** | On each product, customers upload their logo or a candidate photo and type a slogan, name or tagline, then pick the text colour. The design appears instantly on the 3D cap, flag, T-shirt, saree, banner, badge, sticker or muffler. A mockup, the logo and the photo are saved with the order, and the admin can open them. |
| **3D** | The real **Satish Art logo is built in 3D**: the fanned CMYK cards with the S swoosh, on a glossy wordmark plaque. It turns gently and follows the mouse. Caps, T-shirts, sarees, mufflers and badges printed with the Satish Art logo float around it in a premium palette (ivory, maroon, navy, gold). A glow effect is added on desktop. | A flag waves in the wind, and caps, badges, T-shirts and stickers float around. The camera moves as you scroll and follows the mouse. Each product has its own 3D preview that you can rotate and recolour. |
| **Shop** | Product catalogue, bulk price tiers, minimum-order checks, optional stock tracking, GST rate per product, cart and checkout. Payment is **direct UPI (QR code or app link, 0% fee)** or confirm-first/pay-later. Confetti plays when an order succeeds. |
| **Order tracking** | Customers look up their order with the order number and mobile number. They see a status timeline. |
| **Quote form** | Enquiries are saved in Firestore. You can get an optional e-mail alert for each new one. |
| **Gallery** | Photo grid with a lightbox; the admin uploads the photos. |
| **Business tools** | **GST tax invoice PDF** with sequential numbering per financial year (SA/2026-27/0001), CGST+SGST or IGST worked out automatically, HSN codes and the amount in words. Also: sales charts, low-stock alerts, order search, **CSV export** (opens in Excel), a **Settings** page (UPI ID, GSTIN, bank), **WhatsApp status messages ready to send in the customer's language**, and live new-order pop-ups. |
| **Policies** | Privacy, Terms, Refund/Cancellation and Shipping pages. **The text is a template, so have your CA or lawyer review it.** |
| **PWA** | The site can be installed as an app on phones and desktops ("Install app" in the footer). It keeps working offline for pages already visited and caches images. |
| **SEO** | `sitemap.xml` and `robots.txt` are created on every build, and every page has its own title. |
| **Admin panel** (`/admin`) | Dashboard; add, edit and delete products in 3 languages with photo upload and 3D model and colour choice; gallery manager; enquiries with call and WhatsApp buttons; orders with status updates (customers see these when they track). |
| **Languages** | English, Marathi and Hindi switch on every page; the choice is remembered. |
| **Security** | Firestore rules allow customers to create orders and add a UTR once, and nothing else. Only admins can read orders or change data. The admin panel re-checks every total against current prices. |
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

Without Firebase secrets, the GitHub Pages site runs in **demo mode**. Data is saved only in each visitor's own browser. To make it a real shop for free, follow the next section.

## Real shop on the FREE Firebase plan (no card, ₹0)

Everything runs on Firebase's free **Spark** plan: Firestore (database) and Authentication (admin login).
There are no Cloud Functions, no Firebase Storage and no payment-gateway fees.

| Need | Free solution used |
|---|---|
| Website hosting | GitHub Pages |
| Database (orders, products, enquiries, designs) | Firestore, Spark plan (50k reads and 20k writes a day) |
| Admin login | Firebase Authentication |
| Payments | **Direct UPI**: a QR code and "Pay with UPI app" link straight to your UPI ID (0% fee). The customer enters the UTR and you verify it in your bank app. |
| Photos | Compressed inside the database, or optionally the **Cloudinary free plan** for faster image links |
| New-order alerts | A live pop-up and browser notification in the admin panel, plus a "Send order on WhatsApp" button for the customer |

### Setup (about 30 minutes)
1. Go to https://console.firebase.google.com and click **Add project** (Spark plan; no card needed).
2. **Build → Firestore Database → Create** → Production mode → region `asia-south1`.
3. **Build → Authentication → Get started → Email/Password → Enable**.
4. **Project settings → Your apps → Web** → register the app and copy the config into `.env`. Copy `.firebaserc.example` to `.firebaserc` and put in your project id.
5. Publish the security rules and indexes:
```bash
sudo npm install -g firebase-tools
firebase login
firebase deploy --only firestore
```
6. **Create the owner:** open `/admin` on the live site (or click the 👤 **Owner / Staff login** button in the header) and fill in **Create owner account**. The **first account created becomes the permanent owner**. The database rules lock this and it can never be changed. Do it right after going live.
   - **Staff:** the owner adds them from **Admin → Staff** (name, email, password, then "Send on WhatsApp"). Staff can only handle **orders and enquiries**. The owner can block a staff member at any time.
   - **Customers** never log in.
7. Put the `VITE_FIREBASE_*` values in GitHub → Settings → Secrets → Actions. Add `<username>.github.io` under Firebase → Authentication → Settings → **Authorized domains**. Push, or re-run the workflow.
8. Open `/admin` and log in.
   - On the Dashboard, click **Load sample products**.
   - In **Settings**, enter your **UPI ID**, GSTIN and bank details.
   - Edit products and upload photos.

### How a UPI payment works
1. The customer places the order and chooses **Pay by UPI**. They see a QR code with the amount and order number already filled in.
2. They pay from any UPI app, then type the **UTR / reference number** into the site.
3. Admin → Orders shows **"UTR received – verify"**. Check that the money reached your UPI app or bank, then set the status to **paid**. The customer's Track Order page updates.
4. As a safety check, the admin panel compares every order's total with today's prices and flags any mismatch.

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
firestore.rules   Database security rules (what customers and admins may do)
```

## Common edits
- **Phone, email, address:** `src/lib/firebase.js` (`BUSINESS`) and the `contact.address` text in `src/i18n.js`
- **Text in any language:** `src/i18n.js`
- **GST rate and HSN code:** set per product in the admin panel. The default for products without a rate is in `src/data/seed.js`.
- **Policy text:** `src/pages/Policy.jsx`
- **Prices, products, photos:** the admin panel (no code needed)

## Before launch
- [ ] Real prices and minimum quantities for every product
- [ ] Real product photos (at least 800×800) and gallery photos of past work
- [ ] A native speaker checks the Marathi and Hindi text
- [ ] Enter your UPI ID in Admin → Settings, then place a ₹1 test order and pay it yourself
- [ ] Have the policy pages and the GST rates and HSN codes reviewed by your CA
- [ ] Enter your GSTIN and bank details in Admin → Settings
