"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = __importDefault(require("express"));
const zod_1 = require("zod");
exports.authRouter = express_1.default.Router();
const allowedUsernames = ['QATestUser_1', 'QATestUser_2', 'QATestUser_3'];
const allowedPassword = 'Test@1234';
const LoginSchema = zod_1.z.object({
    username: zod_1.z.string().min(4, 'Username must be at least 4 characters'),
    password: zod_1.z.string().min(8, 'Password must be at least 8 characters')
});
exports.authRouter.post('/login', (req, res) => {
    const result = LoginSchema.safeParse(req.body);
    if (!result.success) {
        res.status(400).json({ error: result.error.issues.map(issue => issue.message).join(', ') });
        return;
    }
    const { username, password } = result.data;
    const matchedUsername = allowedUsernames.find(allowedUsername => allowedUsername.toLowerCase() === username.toLowerCase());
    if (!matchedUsername || password !== allowedPassword) {
        res.status(401).json({ error: 'Invalid username or password' });
        return;
    }
    res.json({ authenticated: true, username: matchedUsername });
});
//# sourceMappingURL=auth.js.map