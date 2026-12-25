import { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CompanyState, DeviceMode } from '../types/game';

const MAIN_SAVE_ID = 'main';
const CLOUD_SAVE_SCHEMA_VERSION = 1;

export interface CloudSaveRecord {
  ownerUid: string;
  companyName: string;
  companyLevel: number;
  month: number;
  cash: number;
  deviceMode: DeviceMode;
  schemaVersion: number;
  saveData: CompanyState;
  updatedAtLabel: string;
}

function sanitizeForFirestore(value: unknown): unknown {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeForFirestore(item))
      .filter((item) => item !== undefined);
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      const cleaned = sanitizeForFirestore(v);
      if (cleaned !== undefined) {
        out[k] = cleaned;
      }
    }
    return out;
  }
  return undefined;
}

function buildCompactStateForCloud(company: CompanyState): Record<string, unknown> {
  const trimmedCandidates: Record<string, unknown> = {};
  for (const [slotId, list] of Object.entries(company.candidatesBySlot ?? {})) {
    if (Array.isArray(list)) {
      trimmedCandidates[slotId] = list.slice(0, 3);
    }
  }
  const compact: CompanyState = {
    ...company,
    logs: Array.isArray(company.logs) ? company.logs.slice(0, 60) : [],
    employeeVoiceMessages: Array.isArray(company.employeeVoiceMessages)
      ? company.employeeVoiceMessages.slice(0, 40)
      : [],
    promotionHistory: Array.isArray(company.promotionHistory)
      ? company.promotionHistory.slice(0, 50)
      : [],
    candidatesBySlot: trimmedCandidates as CompanyState['candidatesBySlot'],
  };
  return (sanitizeForFirestore(compact) as Record<string, unknown>) ?? {};
}

function clampString(raw: string, fallback: string, maxLen: number): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const safeEmail = clampString(user.email ?? '', 'unknown@korpora.local', 200);
  const safeDisplayName = clampString(
    user.displayName ?? (user.email ? user.email.split('@')[0] : 'CEO'),
    'CEO',
    80
  );

  let existsSnap = false;
  try {
    const snap = await getDoc(userRef);
    existsSnap = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existsSnap) {
    try {
      await setDoc(userRef, {
        uid: user.uid,
        email: safeEmail,
        displayName: safeDisplayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return;
  }

  try {
    await updateDoc(userRef, {
      email: safeEmail,
      displayName: safeDisplayName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveGameToCloud(
  user: User,
  company: CompanyState,
  deviceMode: DeviceMode
): Promise<{ savedAt: string }> {
  if (!user.emailVerified) {
    throw new Error('EMAIL_NOT_VERIFIED');
  }

  await ensureUserProfile(user);

  const savePath = `users/${user.uid}/saves/${MAIN_SAVE_ID}`;
  const saveRef = doc(db, 'users', user.uid, 'saves', MAIN_SAVE_ID);

  let existingSnap = false;
  try {
    const snap = await getDoc(saveRef);
    existingSnap = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }

  const safeCompanyName = clampString(company.companyName, 'PT Korpora CEO', 120);
  const safeLevel = Math.min(20, Math.max(1, Math.round(company.companyLevel || 1)));
  const safeMonth = Math.min(10000, Math.max(1, Math.round(company.month || 1)));
  const safeCash = Number.isFinite(company.cash) ? Math.round(company.cash) : 0;
  const safeDevice: DeviceMode = deviceMode === 'hp' ? 'hp' : 'pc';
  const saveData = buildCompactStateForCloud(company);

  if (!existingSnap) {
    try {
      await setDoc(saveRef, {
        ownerUid: user.uid,
        companyName: safeCompanyName,
        companyLevel: safeLevel,
        month: safeMonth,
        cash: safeCash,
        deviceMode: safeDevice,
        schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
        saveData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, savePath);
    }
  } else {
    try {
      await updateDoc(saveRef, {
        companyName: safeCompanyName,
        companyLevel: safeLevel,
        month: safeMonth,
        cash: safeCash,
        deviceMode: safeDevice,
        schemaVersion: CLOUD_SAVE_SCHEMA_VERSION,
        saveData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, savePath);
    }
  }

  const now = new Date();
  return {
    savedAt: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  };
}

export async function loadGameFromCloud(user: User): Promise<CloudSaveRecord | null> {
  const savePath = `users/${user.uid}/saves/${MAIN_SAVE_ID}`;
  const saveRef = doc(db, 'users', user.uid, 'saves', MAIN_SAVE_ID);

  try {
    const snap = await getDoc(saveRef);
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const rawUpdated = data.updatedAt as { toDate?: () => Date } | undefined;
    const updatedDate = rawUpdated && typeof rawUpdated.toDate === 'function'
      ? rawUpdated.toDate()
      : null;

    return {
      ownerUid: String(data.ownerUid ?? user.uid),
      companyName: String(data.companyName ?? 'PT Korpora CEO'),
      companyLevel: Number(data.companyLevel ?? 1),
      month: Number(data.month ?? 1),
      cash: Number(data.cash ?? 0),
      deviceMode: data.deviceMode === 'hp' ? 'hp' : 'pc',
      schemaVersion: Number(data.schemaVersion ?? 1),
      saveData: data.saveData as CompanyState,
      updatedAtLabel: updatedDate
        ? updatedDate.toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'Baru saja',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.toLowerCase().includes('quota exceeded');
}
