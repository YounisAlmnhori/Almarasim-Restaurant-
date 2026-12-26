import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { adminUsers } from '../db/schema.ts';

export interface AdminRecord {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminUser?: AdminRecord;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'غير مصرح: يرجى تسجيل الدخول أولاً.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'غير مصرح: رمز الدخول فارغ.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const email = (decoded.email ?? '').toLowerCase();

    // Check by UID first, then by email (pre-invited admin)
    let [admin] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.uid, decoded.uid))
      .limit(1);

    if (!admin && email) {
      const [invited] = await db
        .select()
        .from(adminUsers)
        .where(sql`lower(${adminUsers.email}) = ${email}`)
        .limit(1);

      if (invited) {
        const [linked] = await db
          .update(adminUsers)
          .set({
            uid: decoded.uid,
            displayName: decoded.name || invited.displayName,
            lastLoginAt: new Date(),
          })
          .where(eq(adminUsers.id, invited.id))
          .returning();
        admin = linked;
      }
    }

    if (!admin || !admin.isActive) {
      res.status(403).json({
        error: 'هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة.',
      });
      return;
    }

    req.adminUser = {
      id: admin.id,
      uid: admin.uid,
      email: admin.email,
      displayName: admin.displayName,
      role: admin.role,
      isActive: admin.isActive,
    };

    next();
  } catch (error) {
    console.error('Admin verification failed:', error);
    res.status(401).json({ error: 'انتهت جلسة الدخول أو الرمز غير صالح.' });
  }
};
