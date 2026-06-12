"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requirePremium = requirePremium;
const supabase_1 = require("../lib/supabase");
async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing authorization header' });
    }
    const token = authHeader.split(' ')[1];
    const { data, error } = await supabase_1.supabase.auth.getUser(token);
    if (error || !data.user) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
    // Fetch user profile for plan info
    const { data: profile, error: profileError } = await supabase_1.supabase
        .from('users')
        .select('plan')
        .eq('id', data.user.id)
        .maybeSingle();
   if (profileError) {
    console.log('PROFILE ERROR:', profileError);
    return res.status(500).json({
        error: 'Failed to load user profile',
        details: profileError
    });
}
    req.user = {
        id: data.user.id,
        email: data.user.email,
        plan: profile?.plan || 'free',
    };
    next();
}
function requirePremium(req, res, next) {
    if (req.user?.plan !== 'premium') {
        return res.status(403).json({
            error: 'Premium subscription required',
            upgrade: true,
        });
    }
    next();
}
//# sourceMappingURL=auth.js.map