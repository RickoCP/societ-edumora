import type {PoolClient} from 'pg';
export const dedicatedTenant=()=>process.env.EDUMORA_DEDICATED_TENANT_ID?.trim()||null;
export async function assertDedicatedCell(client:PoolClient){
 const id=dedicatedTenant();if(!id)return;
 if(!/^[A-Za-z0-9_-]{1,150}$/.test(id))throw Error('Invalid dedicated tenant identifier');
 const result=await client.query('SELECT id,slug FROM edumora.tenants ORDER BY id');
 const tenants=result.rows.filter(t=>t.slug!=='edumora-platform');
 if(tenants.length!==1||tenants[0].id!==id)throw Error('Dedicated database must contain exactly the configured tenant');
}
