import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import * as StaticCfg from '../firebaseconfigurations/config.js'

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const hasEnvConfig = Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId)
const hasStaticConfig = Boolean(StaticCfg && StaticCfg.auth && StaticCfg.googleProvider)
export const firebaseEnabled = hasEnvConfig || hasStaticConfig

let app = null
let auth = null
let provider = null
let db = null

if (hasStaticConfig) {
  app = StaticCfg.app
  auth = StaticCfg.auth
  provider = StaticCfg.googleProvider
  db = StaticCfg.db
} else if (hasEnvConfig) {
  app = initializeApp(cfg)
  auth = getAuth(app)
  provider = new GoogleAuthProvider()
  db = getFirestore(app)
}

export { app, auth, provider, db, signInWithPopup }


