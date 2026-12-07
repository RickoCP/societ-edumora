import 'dotenv/config';
import {Pool} from 'pg';
import {enterControlScope} from '../src/server/storage/relational.ts';
import {scanOrphanMedia} from '../src/server/media.ts';
if(!process.env.DATABASE_URL||process.env.EDUMORA_STORAGE_MODE!=='relational')throw Error('Relational storage required');
const pool=new Pool({connectionString:process.env.DATABASE_URL});
try{const client=await pool.connect();try{
 await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock_shared(82733001)');await enterControlScope(client);
 const r=await client.query('SELECT "objectKey" FROM edumora."mediaAssets"');
 await client.query('COMMIT');
 const candidates=await scanOrphanMedia(new Set(r.rows.map(x=>x.objectKey)));
 console.log('Dry run — orphan candidate count:',candidates,'; no objects deleted.');
}finally{client.release();}}finally{await pool.end();}
