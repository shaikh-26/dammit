"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const schemaPath = node_path_1.default.resolve(__dirname, '../../schema.sql');
function main() {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
        throw new Error('Missing Supabase environment variables');
    }
    if (!node_fs_1.default.existsSync(schemaPath)) {
        throw new Error(`Schema file not found at ${schemaPath}`);
    }
    const schema = node_fs_1.default.readFileSync(schemaPath, 'utf8');
    console.log('Database migration helper loaded.');
    console.log(`Schema path: ${schemaPath}`);
    console.log(`Schema size: ${schema.length} bytes`);
    console.log('Apply schema.sql in the Supabase SQL editor or via your preferred SQL migration tool.');
}
main();
//# sourceMappingURL=migrate.js.map