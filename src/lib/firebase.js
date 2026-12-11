import { initializeApp } from 'firebase/app'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const env = import.meta.env

export const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

/** No Firebase config → demo mode (sample data + localStorage). */
export const isDemo = !config.apiKey || !config.projectId

export const app = isDemo ? null : initializeApp(config)
// Offline cache: repeat visits read products/gallery from the phone, saving the free daily quota.
export const db = app ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }) : null
export const auth = app ? getAuth(app) : null

export const BUSINESS = {
  phone: env.VITE_BUSINESS_PHONE || '919422063554',
  phoneDisplay: '+91 94220 63554',
  email: env.VITE_BUSINESS_EMAIL || 'satishart123@gmail.com',
  mapsUrl: 'https://maps.app.goo.gl/nutzpzVy2Wsut7iZ8',
  mapsEmbed:
    'https://maps.google.com/maps?q=Satish+Art+Swami+Samarth+Road+Kedgaon+Station+Maharashtra+412203&output=embed&z=16',
  since: 1991,
}

export const waLink = (msg) =>
  `https://wa.me/${BUSINESS.phone}?text=${encodeURIComponent(msg)}`
