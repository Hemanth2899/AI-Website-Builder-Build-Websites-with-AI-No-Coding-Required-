import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db, signInWithGooglePopup, signOutFirebase } from '../firebase.ts';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors.ts';
import { STARTER_TEMPLATES } from '../data/templates.ts';
import { PLAN_CATALOG, type SubscriptionRecord, type UserProfile } from '../types/builder.ts';

const BOOTSTRAP_ADMIN_EMAIL = '259y5a3306@ksrmce.ac.in';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  subscription: SubscriptionRecord | null;
  authReady: boolean;
  loading: boolean;
  isAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const inFlightEnsureRef = useRef<Map<string, Promise<void>>>(new Map());

  const runEnsureUserAccount = useCallback(async (fbUser: User) => {
    const uid = fbUser.uid;
    const email = (fbUser.email || 'user@auraforge.studio').slice(0, 200);
    const isBootstrapAdmin = email === BOOTSTRAP_ADMIN_EMAIL;

    // 1. User profile
    const userRef = doc(db, 'users', uid);
    let loadedProfile: UserProfile | null = null;
    let isNewlyCreated = false;
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const initialPlan = PLAN_CATALOG.free;
        const newProfile = {
          uid,
          email,
          displayName: (fbUser.displayName || email.split('@')[0] || 'Creator').slice(0, 120),
          avatarUrl: (fbUser.photoURL || '').slice(0, 1000),
          company: '',
          bio: '',
          role: isBootstrapAdmin ? 'admin' : 'user',
          plan: 'free',
          aiCreditsUsed: 0,
          aiCreditsLimit: initialPlan.monthlyAiLimit,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        loadedProfile = { ...newProfile, role: isBootstrapAdmin ? 'admin' : 'user', plan: 'free' };
        isNewlyCreated = true;
      } else {
        loadedProfile = snap.data() as UserProfile;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }

    // Welcome notification (isolated non-blocking write)
    if (isNewlyCreated) {
      try {
        const notifId = `notif_welcome_${uid.slice(0, 12)}`;
        const notifRef = doc(db, 'notifications', notifId);
        const notifSnap = await getDoc(notifRef);
        if (!notifSnap.exists()) {
          await setDoc(notifRef, {
            id: notifId,
            uid,
            title: 'Welcome to AuraForge Studio',
            message: 'Describe your first website in the AI Generator or clone a starter template.',
            category: 'system',
            read: false,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('Welcome notification creation skipped:', err);
      }
    }

    // 2. Ensure admin record for bootstrap admin
    if (isBootstrapAdmin) {
      try {
        const adminRef = doc(db, 'admins', uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid,
            email,
            createdAt: serverTimestamp(),
          });
        }
        // Seed starter templates once if first template missing
        const firstTpl = await getDoc(doc(db, 'templates', STARTER_TEMPLATES[0].id));
        if (!firstTpl.exists()) {
          for (const tpl of STARTER_TEMPLATES) {
            const tplRef = doc(db, 'templates', tpl.id);
            const tplSnap = await getDoc(tplRef);
            if (!tplSnap.exists()) {
              await setDoc(tplRef, {
                ...tpl,
                createdBy: uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }
        }
      } catch (err) {
        console.warn('Admin bootstrap check skipped:', err);
      }
    }

    // 3. Ensure default project exists
    const projId = `proj_${uid.slice(0, 24)}`;
    try {
      const projRef = doc(db, 'projects', projId);
      const projSnap = await getDoc(projRef);
      if (!projSnap.exists()) {
        await setDoc(projRef, {
          id: projId,
          ownerId: uid,
          name: 'Default Workspace',
          description: 'Primary workspace for AI-generated websites',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${projId}`);
    }

    // 4. Ensure subscription doc exists
    const subRef = doc(db, 'subscriptions', uid);
    let loadedSub: SubscriptionRecord | null = null;
    try {
      const subSnap = await getDoc(subRef);
      if (!subSnap.exists()) {
        const newSub = {
          uid,
          email,
          plan: 'free' as const,
          status: 'active' as const,
          billingCycle: 'monthly' as const,
          monthlyAiLimit: PLAN_CATALOG.free.monthlyAiLimit,
          siteLimit: PLAN_CATALOG.free.siteLimit,
          priceUsd: 0,
          updatedAt: serverTimestamp(),
        };
        await setDoc(subRef, newSub);
        loadedSub = { ...newSub };
      } else {
        loadedSub = subSnap.data() as SubscriptionRecord;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `subscriptions/${uid}`);
    }

    setProfile(loadedProfile);
    setSubscription(loadedSub);
  }, []);

  const ensureUserAccount = useCallback(
    async (fbUser: User) => {
      const existingPromise = inFlightEnsureRef.current.get(fbUser.uid);
      if (existingPromise) {
        return existingPromise;
      }
      const promise = runEnsureUserAccount(fbUser).finally(() => {
        inFlightEnsureRef.current.delete(fbUser.uid);
      });
      inFlightEnsureRef.current.set(fbUser.uid, promise);
      return promise;
    },
    [runEnsureUserAccount]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        try {
          await ensureUserAccount(fbUser);
          setAuthError(null);
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Account initialization failed');
        }
      } else {
        setProfile(null);
        setSubscription(null);
      }
      setAuthReady(true);
      setLoading(false);
    });
    return unsub;
  }, [ensureUserAccount]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setLoading(true);
    try {
      const res = await signInWithGooglePopup();
      if (res.user) {
        await ensureUserAccount(res.user);
      }
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in was canceled or blocked.';
      setAuthError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [ensureUserAccount]);

  const signOut = useCallback(async () => {
    await signOutFirebase();
    setProfile(null);
    setSubscription(null);
  }, []);

  const refreshAccount = useCallback(async () => {
    if (auth.currentUser) {
      await ensureUserAccount(auth.currentUser);
    }
  }, [ensureUserAccount]);

  const authFetch = useCallback(async (url: string, init: RequestInit = {}) => {
    await auth.authStateReady();
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Please sign in to perform this action.');
    }
    const token = await current.getIdToken();
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, { ...init, headers });
  }, []);

  const isAdmin = Boolean(
    user?.email === BOOTSTRAP_ADMIN_EMAIL || profile?.role === 'admin'
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        subscription,
        authReady,
        loading,
        isAdmin,
        authError,
        signInWithGoogle,
        signOut,
        refreshAccount,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
