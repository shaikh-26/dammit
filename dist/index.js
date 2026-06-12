"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const express_rate_limit_1 = require("express-rate-limit");
const auth_1 = __importDefault(require("./routes/auth"));
const documents_1 = __importDefault(require("./routes/documents"));
const narration_1 = __importDefault(require("./routes/narration"));
const chat_1 = __importDefault(require("./routes/chat"));
const quiz_1 = __importDefault(require("./routes/quiz"));
const summary_1 = __importDefault(require("./routes/summary"));
const tts_1 = __importDefault(require("./routes/tts"));
const sessions_1 = __importDefault(require("./routes/sessions"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 4000;
// Security
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
}));
// Logging
app.use((0, morgan_1.default)('dev'));
// Body parsing
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
// Rate limiting
const limiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/', limiter);
// Routes
app.use('/api/auth', auth_1.default);
app.use('/api/documents', documents_1.default);
app.use('/api/narration', narration_1.default);
app.use('/api/chat', chat_1.default);
app.use('/api/quiz', quiz_1.default);
app.use('/api/summary', summary_1.default);
app.use('/api/tts', tts_1.default);
app.use('/api/sessions', sessions_1.default);
// Health check
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
// 404 handler
app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
});
// Error handler
app.use((err, _req, res, _next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error', message: err.message });
});
app.listen(PORT, () => {
    console.log(`🚀 Dammit backend running on http://localhost:${PORT}`);
});
exports.default = app;
//# sourceMappingURL=index.js.map