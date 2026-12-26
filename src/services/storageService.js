import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  getDocs,
} from 'firebase/firestore';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';

const LOCAL_SESSIONS_KEY = 'tln_demo_sessions';
const LOCAL_SUBMISSIONS_PREFIX = 'tln_demo_submissions_';
const LOCAL_TEACHERS_KEY = 'tln_demo_teachers';
const CLIENT_ID_KEY = 'tln_client_id';
const ADMIN_PIN_KEY = 'tln_admin_pin';
const CHANNEL_NAME = 'tln_realtime_sync';

const channel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

export function getClientId() {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = 'grp_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function getAdminPin() {
  return localStorage.getItem(ADMIN_PIN_KEY) || import.meta.env.VITE_ADMIN_PIN || '1234';
}

export function setAdminPin(newPin) {
  localStorage.setItem(ADMIN_PIN_KEY, newPin.trim());
}

export function generateSessionCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ---------- Local / Demo Storage Helpers ----------

function readLocalSessions() {
  try {
    const raw = localStorage.getItem(LOCAL_SESSIONS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  // Tạo sẵn 1 phiên mẫu khi mới mở lần đầu ở chế độ Demo
  const defaultSession = {
    id: 'LOP01',
    title: 'Thảo luận nhóm - Buổi đào tạo mẫu',
    isLocked: false,
    presetGroups: ['Nhóm 1', 'Nhóm 2', 'Nhóm 3', 'Nhóm 4'],
    allowCustomGroup: true,
    presetTasks: [
      'Nhiệm vụ 1: Phân tích vấn đề hiện tại và đề xuất 3 giải pháp cải tiến.',
      'Nhiệm vụ 2: Liệt kê các rủi ro chính khi triển khai và cách phòng tránh.',
    ],
    allowCustomTask: true,
    createdAt: Date.now(),
  };
  localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify([defaultSession]));
  return [defaultSession];
}

function writeLocalSessions(sessions) {
  localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(sessions));
  channel?.postMessage({ type: 'sessions_updated' });
}

function readLocalSubmissions(sessionId) {
  try {
    const raw = localStorage.getItem(LOCAL_SUBMISSIONS_PREFIX + sessionId);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalSubmissions(sessionId, submissions) {
  localStorage.setItem(LOCAL_SUBMISSIONS_PREFIX + sessionId, JSON.stringify(submissions));
  channel?.postMessage({ type: 'submissions_updated', sessionId });
}

function readLocalTeachers() {
  try {
    const raw = localStorage.getItem(LOCAL_TEACHERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalTeachers(teachers) {
  localStorage.setItem(LOCAL_TEACHERS_KEY, JSON.stringify(teachers));
  channel?.postMessage({ type: 'teachers_updated' });
}

// ---------- Public API (Auto-switches Firebase / Local) ----------

export function subscribeSessions(callback) {
  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const q = query(collection(db, 'sessions'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        callback(list, null);
      },
      (err) => {
        console.error('Firestore subscribeSessions error:', err);
        callback([], err);
      }
    );
  }

  const emit = () => {
    const list = readLocalSessions().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(list, null);
  };
  emit();

  const onChannel = (e) => {
    if (e.data?.type === 'sessions_updated') emit();
  };
  const onStorage = (e) => {
    if (e.key === LOCAL_SESSIONS_KEY) emit();
  };
  channel?.addEventListener('message', onChannel);
  window.addEventListener('storage', onStorage);
  return () => {
    channel?.removeEventListener('message', onChannel);
    window.removeEventListener('storage', onStorage);
  };
}

export function subscribeSession(sessionId, callback) {
  if (!sessionId) {
    callback(null, null);
    return () => {};
  }

  const normalizedId = sessionId.trim().toUpperCase();

  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const ref = doc(db, 'sessions', normalizedId);
    return onSnapshot(
      ref,
      (snap) => {
        callback(snap.exists() ? { id: snap.id, ...snap.data() } : null, null);
      },
      (err) => {
        console.error('Firestore subscribeSession error:', err);
        callback(null, err);
      }
    );
  }

  const emit = () => {
    const found = readLocalSessions().find((s) => s.id === normalizedId) || null;
    callback(found, null);
  };
  emit();

  const onChannel = (e) => {
    if (e.data?.type === 'sessions_updated') emit();
  };
  const onStorage = (e) => {
    if (e.key === LOCAL_SESSIONS_KEY) emit();
  };
  channel?.addEventListener('message', onChannel);
  window.addEventListener('storage', onStorage);
  return () => {
    channel?.removeEventListener('message', onChannel);
    window.removeEventListener('storage', onStorage);
  };
}

export async function createOrUpdateSession(sessionData) {
  const id = sessionData.id.trim().toUpperCase();
  const payload = {
    id,
    title: sessionData.title.trim() || `Phiên thảo luận ${id}`,
    isLocked: Boolean(sessionData.isLocked),
    presetGroups: Array.isArray(sessionData.presetGroups) ? sessionData.presetGroups : [],
    allowCustomGroup: sessionData.allowCustomGroup !== false,
    presetTasks: Array.isArray(sessionData.presetTasks) ? sessionData.presetTasks : [],
    allowCustomTask: sessionData.allowCustomTask !== false,
    ownerId: sessionData.ownerId || 'admin',
    ownerName: sessionData.ownerName || 'Quản trị viên',
    createdAt: sessionData.createdAt || Date.now(),
    updatedAt: Date.now(),
  };

  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    await setDoc(doc(db, 'sessions', id), payload, { merge: true });
    return payload;
  }

  const list = readLocalSessions();
  const idx = list.findIndex((s) => s.id === id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...payload };
  } else {
    list.unshift(payload);
  }
  writeLocalSessions(list);
  return payload;
}

export async function updatePresentationState(sessionId, presentation) {
  const id = sessionId.trim().toUpperCase();
  const payload = {
    active: Boolean(presentation.active),
    showQr: Boolean(presentation.showQr),
    submissionIds: Array.isArray(presentation.submissionIds) ? presentation.submissionIds : [],
    fontScale: typeof presentation.fontScale === 'number' ? presentation.fontScale : 1,
    updatedAt: Date.now(),
  };

  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    await setDoc(doc(db, 'sessions', id), { presentation: payload }, { merge: true });
    return payload;
  }

  const list = readLocalSessions();
  const idx = list.findIndex((s) => s.id === id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], presentation: payload };
    writeLocalSessions(list);
  }
  return payload;
}

export async function deleteSession(sessionId) {
  const id = sessionId.trim().toUpperCase();
  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const subsSnap = await getDocs(collection(db, 'sessions', id, 'submissions'));
    await Promise.all(subsSnap.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(doc(db, 'sessions', id));
    return;
  }

  const list = readLocalSessions().filter((s) => s.id !== id);
  writeLocalSessions(list);
  localStorage.removeItem(LOCAL_SUBMISSIONS_PREFIX + id);
}

export function subscribeSubmissions(sessionId, callback) {
  if (!sessionId) {
    callback([], null);
    return () => {};
  }
  const id = sessionId.trim().toUpperCase();

  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const q = query(
      collection(db, 'sessions', id, 'submissions'),
      orderBy('updatedAt', 'desc')
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        callback(items, null);
      },
      (err) => {
        console.error('Firestore subscribeSubmissions error:', err);
        callback([], err);
      }
    );
  }

  const emit = () => {
    const items = readLocalSubmissions(id).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    callback(items, null);
  };
  emit();

  const onChannel = (e) => {
    if (e.data?.type === 'submissions_updated' && e.data.sessionId === id) emit();
  };
  const onStorage = (e) => {
    if (e.key === LOCAL_SUBMISSIONS_PREFIX + id) emit();
  };
  channel?.addEventListener('message', onChannel);
  window.addEventListener('storage', onStorage);
  return () => {
    channel?.removeEventListener('message', onChannel);
    window.removeEventListener('storage', onStorage);
  };
}

export async function submitGroupWork(sessionId, submissionId, data) {
  const id = sessionId.trim().toUpperCase();
  const now = Date.now();
  const deviceCode = submissionId.replace(/^grp_/, '').slice(0, 4).toUpperCase();
  const payload = {
    id: submissionId,
    deviceCode,
    groupName: data.groupName.trim(),
    taskPrompt: data.taskPrompt.trim(),
    content: data.content.trim(),
    status: data.status || 'submitted',
    submittedAt: data.submittedAt || now,
    updatedAt: now,
  };

  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    await setDoc(doc(db, 'sessions', id, 'submissions', submissionId), payload, {
      merge: true,
    });
    return payload;
  }

  const items = readLocalSubmissions(id);
  const idx = items.findIndex((item) => item.id === submissionId);
  if (idx >= 0) {
    items[idx] = { ...items[idx], ...payload };
  } else {
    items.unshift(payload);
  }
  writeLocalSubmissions(id, items);
  return payload;
}

export async function deleteSubmission(sessionId, submissionId) {
  const id = sessionId.trim().toUpperCase();
  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    await deleteDoc(doc(db, 'sessions', id, 'submissions', submissionId));
    return;
  }
  const items = readLocalSubmissions(id).filter((item) => item.id !== submissionId);
  writeLocalSubmissions(id, items);
}

// ---------- Teacher Account Management & Auth ----------

export function subscribeTeachers(callback) {
  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const q = query(collection(db, 'teachers'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        callback(list, null);
      },
      (err) => {
        console.error('Firestore subscribeTeachers error:', err);
        callback([], err);
      }
    );
  }

  const emit = () => {
    const list = readLocalTeachers().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(list, null);
  };
  emit();

  const onChannel = (e) => {
    if (e.data?.type === 'teachers_updated') emit();
  };
  const onStorage = (e) => {
    if (e.key === LOCAL_TEACHERS_KEY) emit();
  };
  channel?.addEventListener('message', onChannel);
  window.addEventListener('storage', onStorage);
  return () => {
    channel?.removeEventListener('message', onChannel);
    window.removeEventListener('storage', onStorage);
  };
}

export async function createOrUpdateTeacher(teacherData) {
  const username = teacherData.username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '');
  if (!username || username === 'admin') {
    throw new Error('Tên đăng nhập không hợp lệ hoặc trùng với tài khoản admin.');
  }

  const payload = {
    id: username,
    username,
    fullName: teacherData.fullName.trim() || username,
    password: teacherData.password.trim(),
    active: teacherData.active !== false,
    createdAt: teacherData.createdAt || Date.now(),
    updatedAt: Date.now(),
  };

  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    await setDoc(doc(db, 'teachers', username), payload, { merge: true });
    return payload;
  }

  const list = readLocalTeachers();
  const idx = list.findIndex((t) => t.username === username);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...payload };
  } else {
    list.unshift(payload);
  }
  writeLocalTeachers(list);
  return payload;
}

export async function deleteTeacher(username) {
  const id = username.trim().toLowerCase();
  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    await deleteDoc(doc(db, 'teachers', id));
    return;
  }
  const list = readLocalTeachers().filter((t) => t.username !== id);
  writeLocalTeachers(list);
}

export async function authenticateAccount(usernameInput, passwordInput) {
  const username = (usernameInput || 'admin').trim().toLowerCase();
  const secret = (passwordInput || '').trim();

  if (username === 'admin') {
    if (secret === getAdminPin()) {
      return { role: 'admin', username: 'admin', fullName: 'Quản trị viên (Admin)' };
    }
    throw new Error('Mã PIN Admin không đúng.');
  }

  let teacher = null;
  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const snap = await getDoc(doc(db, 'teachers', username));
    if (snap.exists()) {
      teacher = { id: snap.id, ...snap.data() };
    }
  } else {
    teacher = readLocalTeachers().find((t) => t.username === username) || null;
  }

  if (!teacher) {
    throw new Error(`Không tìm thấy tài khoản giảng viên "${username}".`);
  }
  if (teacher.active === false) {
    throw new Error('Tài khoản giảng viên này đang bị khóa bởi Admin.');
  }
  if (teacher.password !== secret) {
    throw new Error('Mật khẩu giảng viên không đúng.');
  }

  return {
    role: 'teacher',
    username: teacher.username,
    fullName: teacher.fullName || teacher.username,
  };
}
