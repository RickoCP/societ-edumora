import 'dotenv/config';
import {initializeStorage} from '../src/server/persistence.ts';
if(process.env.EDUMORA_STORAGE_MODE!=='relational'||!process.env.EDUMORA_RUNTIME_DB_ROLE||!process.env.EDUMORA_MIGRATION_DATABASE_URL||process.env.EDUMORA_SCHEMA_MANAGED==='true')throw Error('Migration requires explicit owner and runtime connection URLs; managed mode must be disabled');
await initializeStorage();
console.log('Edumora migration and runtime role verification completed.');
process.exit(0);
