import { verifyAccessToken } from '../tokens.js';

export function authenticate(store) {
  return async (req, res, next) => {
    const header = req.get('authorization');
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    try {
      const payload = verifyAccessToken(header.slice(7));
      if (payload.type !== 'access') {
        return res.status(401).json({ error: 'Invalid access token' });
      }

      const user = await store.findById(payload.sub);
      if (!user) {
        return res.status(401).json({ error: 'User no longer exists' });
      }

      req.user = store.publicUser(user);
      next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired access token' });
    }
  };
}
