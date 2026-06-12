"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const supabase_1 = require("../lib/supabase");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Get current user profile
router.get('/me', auth_1.requireAuth, async (req, res) => {
    try {
        const { data, error } = await supabase_1.supabase
            .from('users')
            .select('*')
            .eq('id', req.user.id)
            .maybeSingle();
        if (error)
            throw error;
        if (!data)
            return res.status(404).json({ error: 'User profile not found' });
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});
// Create or update user profile after signup
router.post('/profile', auth_1.requireAuth, async (req, res) => {
    try {
        const { name } = req.body;
        const { data, error } = await supabase_1.supabase
            .from('users')
            .upsert({
            id: req.user.id,
            email: req.user.email,
            name: name || null,
            plan: 'free',
        })
            .select()
            .maybeSingle();
        if (error)
            throw error;
        if (!data)
            return res.status(500).json({ error: 'Failed to update profile' });
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to update profile' });
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map