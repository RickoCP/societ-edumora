import {useEffect,useRef,useState} from 'react';
import {Camera,QrCode,X} from 'lucide-react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {formatPickupQR,parsePickupQR} from './qr-format.ts';

export function PickupQRCode({id,code}:{id:string;code:string}){
 const [src,setSrc]=useState('');
 useEffect(()=>{
  let alive=true;
  setSrc('');
  QRCode.toDataURL(formatPickupQR(id,code),{width:220,margin:2,errorCorrectionLevel:'M'})
   .then(url=>{if(alive)setSrc(url);})
   .catch(()=>{});
  return()=>{alive=false;};
 },[id,code]);
 return src
  ? <img src={src} alt="QR penjemputan sekali pakai" width={168} height={168} className="bg-white p-2 rounded-xl border border-indigo-100 mx-auto shadow-2xs"/>
  : null;
}

export function PickupCodeField({id}:{id:string}){
 const [code,setCode]=useState('');
 const [scan,setScan]=useState(false);
 const [error,setError]=useState('');
 const video=useRef<HTMLVideoElement>(null);

 useEffect(()=>{
  if(!scan)return;
  let alive=true,stream:MediaStream|undefined,frame=0;
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const loop=()=>{
   if(!alive)return;
   const v=video.current;
   if(v&&ctx&&v.readyState>=2&&v.videoWidth){
    canvas.width=Math.min(640,v.videoWidth);
    canvas.height=Math.round(v.videoHeight*canvas.width/v.videoWidth);
    ctx.drawImage(v,0,0,canvas.width,canvas.height);
    const image=ctx.getImageData(0,0,canvas.width,canvas.height);
    const result=jsQR(image.data,image.width,image.height,{inversionAttempts:'dontInvert'});
    if(result){
     const parsed=parsePickupQR(result.data,id);
     if(parsed){setCode(parsed);setError('');setScan(false);return;}
     setError('QR bukan untuk penjemputan ini.');
    }
   }
   frame=requestAnimationFrame(loop);
  };
  if(!navigator.mediaDevices?.getUserMedia){
   setError('Kamera memerlukan HTTPS atau perangkat yang mendukung. Gunakan kode manual.');
   setScan(false);
   return;
  }
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}).then(s=>{
   if(!alive){s.getTracks().forEach(t=>t.stop());return;}
   stream=s;
   if(video.current){
    video.current.srcObject=s;
    void video.current.play().catch(()=>{setError('Kamera tidak dapat diputar.');setScan(false);});
    frame=requestAnimationFrame(loop);
   }
  }).catch(()=>{
   if(alive){setError('Kamera tidak dapat diakses. Gunakan kode manual.');setScan(false);}
  });
  return()=>{alive=false;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());};
 },[scan,id]);

 return (
  <div className="space-y-2">
   <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 space-y-1">
    <span className="inline-flex items-center gap-1.5"><QrCode size={14} className="text-violet-700 dark:text-violet-400"/> Kode dari penjemput</span>
    <input
     name="code"
     value={code}
     onChange={e=>setCode(e.target.value)}
     required
     placeholder="Masukkan 12 karakter kode"
     className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider min-h-[44px] focus:outline-none focus:ring-2 focus:ring-violet-500/40"
     maxLength={30}
    />
   </label>
   <button
    type="button"
    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
    onClick={()=>{setError('');setScan(s=>!s);}}
   >
    {scan?<><X size={14}/> Tutup kamera</>:<><Camera size={14}/> Scan QR penjemputan</>}
   </button>
   {scan&&<video ref={video} autoPlay muted playsInline className="w-full max-w-sm rounded-xl border border-indigo-100 dark:border-slate-700"/>}
   {error&&<p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-300">{error}</p>}
   <p className="text-[11px] text-slate-500 dark:text-slate-400">QR hanya mengisi kode; identitas dan serah terima masih wajib diverifikasi fisik oleh petugas.</p>
  </div>
 );
}
