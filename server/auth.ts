import type { NextFunction, Request, Response } from 'express';
import firebaseConfig from '../firebase-applet-config.json';

export interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export interface AuthedRequest extends Request {
  authUser?: VerifiedUser;
}

export const BOOTSTRAP_ADMIN_EMAIL = '259y5a3306@ksrmce.ac.in';

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedUser | null> {
  if (!idToken || !firebaseConfig.apiKey) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const u = data.users?.[0];
    if (!u?.localId || !u?.email) return null;
    return {
      uid: u.localId,
      email: u.email,
      emailVerified: Boolean(u.emailVerified),
    };
  } catch (err) {
    console.error('Firebase token lookup failed:', err);
    return null;
  }
}

export async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const user = await verifyFirebaseIdToken(token);
  if (!user || !user.emailVerified) {
    res.status(401).json({ error: 'Invalid or unverified session token.' });
    return;
  }
  req.authUser = user;
  next();
}
