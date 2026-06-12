import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';

const schemaPath = path.resolve(__dirname, '../../schema.sql');

function main() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Missing Supabase environment variables');
  }

  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Schema file not found at ${schemaPath}`);
  }

  const schema = fs.readFileSync(schemaPath, 'utf8');

  console.log('Database migration helper loaded.');
  console.log(`Schema path: ${schemaPath}`);
  console.log(`Schema size: ${schema.length} bytes`);
  console.log('Apply schema.sql in the Supabase SQL editor or via your preferred SQL migration tool.');
}

main();