import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {scanMedia,validMedia} from '../src/server/media.ts';
const pdf=Buffer.from('%PDF-1.7\nfixture');assert(validMedia(pdf,'application/pdf'));assert(!validMedia(pdf,'image/png'));
async function mockScan(response:string){
 const server=createServer(socket=>{let data=Buffer.alloc(0);socket.on('data',chunk=>{data=Buffer.concat([data,chunk]);if(data.length>=10+4+pdf.length+4){assert(data.subarray(0,9).equals(Buffer.from('zINSTREAM')));socket.end(response+'\0');}});});
 server.listen(0,'127.0.0.1');await once(server,'listening');try{return await scanMedia(pdf,'127.0.0.1',(server.address() as any).port);}finally{server.close();await once(server,'close');}
}
assert(await mockScan('stream: OK'));assert.equal(await mockScan('stream: Eicar-Signature FOUND'),false);
await assert.rejects(mockScan('stream: ERROR'));
console.log('Media magic-byte validation, scanner protocol, malware/error fail-closed checks passed (mock ClamAV).');
