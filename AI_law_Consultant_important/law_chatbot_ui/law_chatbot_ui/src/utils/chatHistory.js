// src/utils/chatHistory.js
// Saves chat history to Firestore per user (logged-in) or localStorage (guest)

import { db } from '../lib/firebase'
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
} from 'firebase/firestore'

const GUEST_KEY = 'chatHistory'

// ── Firestore helpers ──────────────────────────────────────────────────────

function userDocRef(userId) {
  // Each user gets one document: chatHistory/{userId}
  return doc(db, 'chatHistory', userId)
}

export async function loadHistory(userId) {
  if (!userId) {
    // Guest: read from localStorage
    try {
      const raw = localStorage.getItem(GUEST_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }

  // Logged-in: read from Firestore
  try {
    const snap = await getDoc(userDocRef(userId))
    if (snap.exists()) {
      return snap.data().messages || []
    }
    return []
  } catch (e) {
    console.error('[chatHistory] Firestore load error:', e)
    // Fallback to localStorage if Firestore fails
    try {
      const raw = localStorage.getItem(`chatHistory:user:${userId}`)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }
}

export async function saveHistory(userId, messages) {
  if (!messages || messages.length === 0) return

  if (!userId) {
    // Guest: save to localStorage
    localStorage.setItem(GUEST_KEY, JSON.stringify(messages))
    return
  }

  // Logged-in: save to Firestore
  try {
    await setDoc(userDocRef(userId), { messages, updatedAt: Date.now() })
  } catch (e) {
    console.error('[chatHistory] Firestore save error:', e)
    // Fallback to localStorage
    localStorage.setItem(`chatHistory:user:${userId}`, JSON.stringify(messages))
  }
}

export async function clearHistory(userId) {
  if (!userId) {
    localStorage.removeItem(GUEST_KEY)
    return
  }

  try {
    await deleteDoc(userDocRef(userId))
  } catch (e) {
    console.error('[chatHistory] Firestore clear error:', e)
  }
  // Also clear localStorage fallback
  localStorage.removeItem(`chatHistory:user:${userId}`)
}
