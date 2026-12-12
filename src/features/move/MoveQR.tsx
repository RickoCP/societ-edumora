import {useEffect,useRef,useState} from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {formatPickupQR,parsePickupQR} from './qr-format.ts';
export function PickupQRCode({id,code}:{id:string;code:string}){
 const [src,setSrc]=useState('');
 useEffect(()=>{let alive=true;setSrc('');QRCode.toDataURL(formatPickupQR(id,code),{width:240,margin:3,errorCorrectionLevel:'M'}).then(url=>{if(alive)setSrc(url);}).catch(()=>{});return()=>{alive=false;};},[id,code]);
 return src?<img src={src} alt="QR penjemputan sekali pakai" width={200} height={200} className="bg-white rounded-lg mx-auto"/>:null;
}
export function PickupCodeField({id}:{id:string}){
 const [code,setCode]=useState(''),[scan,setScan]=useState(false),[error,setError]=useState('');
 const video=useRef<HTMLVideoElement>(null);
 useEffect(()=>{
  if(!scan)return;let alive=true,stream:MediaStream|undefined,frame=0;const canvas=document.createElement('canvas');const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const loop=()=>{if(!alive)return;const v=video.current;if(v&&ctx&&v.readyState>=2&&v.videoWidth){
   canvas.width=Math.min(640,v.videoWidth);canvas.height=Math.round(v.videoHeight*canvas.width/v.videoWidth);ctx.drawImage(v,0,0,canvas.width,canvas.height);
   const image=ctx.getImageData(0,0,canvas.width,canvas.height),result=jsQR(image.data,image.width,image.height,{inversionAttempts:'dontInvert'});
   if(result){const parsed=parsePickupQR(result.data,id);if(parsed){setCode(parsed);setError('');setScan(false);return;}setError('QR bukan untuk penjemputan ini.');}
  }frame=requestAnimationFrame(loop);};
  if(!navigator.mediaDevices?.getUserMedia){setError('Kamera memerlukan HTTPS atau perangkat yang mendukung. Gunakan kode manual.');setScan(false);return;}
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}).then(s=>{if(!alive){s.getTracks().forEach(t=>t.stop());return;}stream=s;if(video.current){video.current.srcObject=s;void video.current.play().catch(()=>{setError('Kamera tidak dapat diputar.');setScan(false);});frame=requestAnimationFrame(loop);}}).catch(()=>{if(alive){setError('Kamera tidak dapat diakses. Gunakan kode manual.');setScan(false);}});
  return()=>{alive=false;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());};
 },[scan,id]);
 return <div className="space-y-2"><label className="block text-xs font-semibold">Kode dari penjemput<input name="code" value={code} onChange={e=>setCode(e.target.value)} required className="w-full rounded-xl border p-2.5 text-sm" maxLength={30}/></label><button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={()=>{setError('');setScan(s=>!s);}}>{scan?'Tutup kamera':'Scan QR penjemputan'}</button>{scan&&<video ref={video} autoPlay muted playsInline className="w-full max-w-sm rounded-xl"/>}{error&&<p role="alert" className="text-xs text-rose-700">{error}</p>}<p className="text-xs">QR hanya mengisi kode; identitas dan serah terima masih wajib diverifikasi petugas.</p></div>;
}
