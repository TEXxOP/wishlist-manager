import { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import 'dotenv/config';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured');
}
export const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');

// Ignore a client-supplied account ID. Guest IDs are random per-installation
// capabilities and cannot overlap with registered accounts' MongoDB ObjectIds.
export const requireOwner: RequestHandler = (req, res, next) => {
    const auth = req.get('Authorization');
    let owner = req.get('X-User-Id');
    if (auth) {
        try {
            const payload = jwt.verify(auth.replace(/^Bearer /, ''), JWT_SECRET, { algorithms: ['HS256'] });
            owner = typeof payload === 'object' ? payload.userId : undefined;
            if (typeof owner !== 'string' || !/^[a-f0-9]{24}$/i.test(owner)) throw new Error();
        } catch {
            res.status(401).json({ success: false, error: 'Please sign in again.' });
            return;
        }
    } else if (!owner || !/^guest-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(owner)) {
        res.status(401).json({ success: false, error: 'Please update the app and continue as guest or sign in.' });
        return;
    }
    res.locals.userId = owner;
    next();
};
