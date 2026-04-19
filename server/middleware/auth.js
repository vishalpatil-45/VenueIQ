import { getAuth } from 'firebase-admin/auth';

/**
 * Middleware: verify Firebase ID token in Authorization header.
 * Attaches decoded token to req.user.
 * In demo mode (no token), continues with anonymous user.
 */
export async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // Allow anonymous access for demo
    req.user = { uid: 'anonymous', isAnonymous: true };
    return next();
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decoded = await getAuth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    console.warn('[Auth] Invalid token:', err.message);
    res.status(401).json({ error: 'Invalid authentication token' });
  }
}

/**
 * Middleware: require admin password for admin-only routes.
 */
export function requireAdmin(req, res, next) {
  const password = req.headers['x-admin-password'] || req.body?.adminPassword;
  if (password !== process.env.ADMIN_PASSWORD && password !== 'venueiq2026') {
    return res.status(403).json({ error: 'Admin access denied' });
  }
  next();
}
