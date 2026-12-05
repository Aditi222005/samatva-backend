import jwt from 'jsonwebtoken';

/**
 * Verifies the httpOnly `samatva_admin_token` cookie and ensures
 * the authenticated user holds the `admin` role.
 */
export const requireAdmin = (req, res, next) => {
    try {
        const token = req.cookies?.samatva_admin_token;
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please sign in.',
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Administrator privileges required.',
            });
        }

        req.user = decoded;
        return next();
    } catch (error) {
        const message =
            error.name === 'TokenExpiredError'
                ? 'Session expired. Please sign in again.'
                : 'Invalid session. Please sign in again.';

        return res.status(401).json({
            success: false,
            message,
        });
    }
};

/**
 * Secondary guard for sensitive clinical session notes.
 * Must be mounted AFTER `requireAdmin` so `req.user` is populated.
 */
export const requireNotesVault = (req, res, next) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required before unlocking the Clinical Notes Vault.',
            });
        }

        const notesToken = req.cookies?.samatva_notes_vault;
        if (!notesToken) {
            return res.status(403).json({
                success: false,
                message: 'Clinical Notes Vault is locked. Please verify your 6-digit PIN.',
            });
        }

        const decoded = jwt.verify(notesToken, process.env.NOTES_TOKEN_SECRET);
        if (decoded.scope !== 'clinical_notes' || decoded.id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Invalid vault session.',
            });
        }

        return next();
    } catch (error) {
        return res.status(403).json({
            success: false,
            message: 'Clinical Notes Vault expired. Please re-enter your PIN.',
        });
    }
};
