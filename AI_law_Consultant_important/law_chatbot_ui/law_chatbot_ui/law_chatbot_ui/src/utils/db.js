// Simple localStorage-backed DB with SHA-256 password hashing

const USERS_KEY = 'users:v1';
const SESSION_KEY = 'sessionUserId:v1';

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUserId() {
  return localStorage.getItem(SESSION_KEY);
}

export function setCurrentUserId(userId) {
  if (userId) localStorage.setItem(SESSION_KEY, userId);
  else localStorage.removeItem(SESSION_KEY);
}

export async function sha256Hex(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateId() {
  // Lightweight UUID-ish (not RFC), fine for demo/local use
  return 'u_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function findUserByEmail(email) {
  const users = readUsers();
  const target = (email || '').trim().toLowerCase();
  return users.find(u => u.email === target) || null;
}

export function getUserById(id) {
  const users = readUsers();
  return users.find(u => u.id === id) || null;
}

export async function createUser({ email, password }) {
  const users = readUsers();
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new Error('Email and password are required');
  }
  if (findUserByEmail(normalizedEmail)) {
    throw new Error('User already exists');
  }
  const passwordHash = await sha256Hex(password);
  const user = { id: generateId(), email: normalizedEmail, passwordHash };
  users.push(user);
  writeUsers(users);
  return { id: user.id, email: user.email };
}

export async function verifyUser({ email, password }) {
  const user = findUserByEmail(email);
  if (!user) return null;
  const passwordHash = await sha256Hex(password || '');
  if (user.passwordHash !== passwordHash) return null;
  return { id: user.id, email: user.email };
}

// Social auth support
export function ensureSocialUser({ email, provider, providerUid, name }) {
  const users = readUsers();
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail) throw new Error('Email is required');
  let user = users.find(u => u.email === normalizedEmail);
  if (!user) {
    user = { id: generateId(), email: normalizedEmail, provider, providerUid, name };
    users.push(user);
    writeUsers(users);
  } else {
    // Update provider info if missing
    if (!user.provider) {
      user.provider = provider;
      user.providerUid = providerUid;
      user.name = name;
      writeUsers(users);
    }
  }
  return { id: user.id, email: user.email, name: user.name };
}

// Per-user namespaced storage helpers (e.g., chats)
export function getUserScopedKey(userId, baseKey) {
  return `${baseKey}:user:${userId}`;
}

export function readUserData(userId, baseKey, fallback) {
  const k = getUserScopedKey(userId, baseKey);
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

export function writeUserData(userId, baseKey, value) {
  const k = getUserScopedKey(userId, baseKey);
  localStorage.setItem(k, JSON.stringify(value));
}

export function deleteUserById(userId) {
  const users = readUsers();
  const filtered = users.filter(u => u.id !== userId);
  writeUsers(filtered);
}

export function deleteAllUserData(userId) {
  // Remove any localStorage key that is namespaced with this user
  const suffix = `:user:${userId}`;
  const toRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.endsWith(suffix)) toRemove.push(key);
  }
  toRemove.forEach(k => localStorage.removeItem(k));
}


