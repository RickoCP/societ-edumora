package id.edumora.move;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.*;
import android.os.*;
import org.json.JSONObject;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

public class TrackingService extends Service implements LocationListener {
 private static final String CHANNEL="move_tracking";
 private static final int NOTIFICATION_ID=26;
 private LocationManager locationManager;
 private PowerManager powerManager;
 private final ExecutorService executor=Executors.newSingleThreadExecutor();
 private final AtomicBoolean sending=new AtomicBoolean(false);
 private final AtomicInteger consecutiveFailures=new AtomicInteger(0);
 private volatile boolean running=false;
 private String origin,device,secret,trip;
 private long lastSent=0;
 private long nextAllowedSendAt=0;
 private final AtomicLong sequence=new AtomicLong(0);

 @Override public void onCreate(){
  super.onCreate();
  NotificationManager nm=getSystemService(NotificationManager.class);
  nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Pelacakan Edumora Move",NotificationManager.IMPORTANCE_LOW));
  locationManager=getSystemService(LocationManager.class);
  powerManager=getSystemService(PowerManager.class);
 }
 private Notification notification(String description){
  Intent stop=new Intent(this,TrackingService.class).setAction("STOP");
  PendingIntent stopIntent=PendingIntent.getService(this,1,stop,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  PendingIntent open=PendingIntent.getActivity(this,2,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  return new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_menu_mylocation).setContentTitle("Edumora Move — GPS aktif").setContentText(description).setOngoing(true).setContentIntent(open).addAction(new Notification.Action.Builder(null,"Hentikan",stopIntent).build()).build();
 }
 private void update(String description){if(running)getSystemService(NotificationManager.class).notify(NOTIFICATION_ID,notification(description));}
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent==null||"STOP".equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
  if(running)return START_NOT_STICKY;
  origin=intent.getStringExtra("origin");device=intent.getStringExtra("device");secret=intent.getStringExtra("secret");trip=intent.getStringExtra("trip");
  if(origin==null||device==null||secret==null||trip==null){stopSelf();return START_NOT_STICKY;}
  try{
   if(Build.VERSION.SDK_INT>=29)startForeground(NOTIFICATION_ID,notification("Menunggu lokasi kendaraan"),ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
   else startForeground(NOTIFICATION_ID,notification("Menunggu lokasi kendaraan"));
   running=true;
   consecutiveFailures.set(0);
   nextAllowedSendAt=0;
   if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED&&locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER))locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER,5000,0,this,Looper.getMainLooper());
   else if(checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED&&locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER))locationManager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER,5000,0,this,Looper.getMainLooper());
   else{stopSelf();}
  }catch(Exception e){stopSelf();}
  return START_NOT_STICKY; // no permission-independent restart after process kill
 }
 @Override public void onLocationChanged(Location loc){
  long now=System.currentTimeMillis();
  if(!running||now<nextAllowedSendAt||now-lastSent<5000||now-loc.getTime()>45000||!sending.compareAndSet(false,true))return;
  lastSent=now;final long currentSequence=sequence.updateAndGet(old->Math.max(old+1,now));
  final String url=origin+"/api/v1/move-devices/"+device+"/telemetry",credential=secret,tripId=trip;
  executor.execute(()->{
   HttpsURLConnection conn=null;
   PowerManager.WakeLock wakeLock=null;
   try{
    if(powerManager!=null){
     wakeLock=powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"EdumoraMove:TelemetryUpload");
     wakeLock.setReferenceCounted(false);
     wakeLock.acquire(7000L);
    }
    JSONObject event=new JSONObject().put("type","GPS").put("tripId",tripId).put("latitude",loc.getLatitude()).put("longitude",loc.getLongitude()).put("accuracy",loc.getAccuracy());
    JSONObject body=new JSONObject().put("sequence",currentSequence).put("at",loc.getTime()).put("event",event);
    if(!running)return;
    conn=(HttpsURLConnection)new URL(url).openConnection();conn.setRequestMethod("POST");conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(5000);conn.setReadTimeout(5000);conn.setDoOutput(true);
    conn.setRequestProperty("Authorization","Bearer "+credential);conn.setRequestProperty("Content-Type","application/json");
    try(java.io.OutputStream stream=conn.getOutputStream()){stream.write(body.toString().getBytes(StandardCharsets.UTF_8));}
    int status=conn.getResponseCode();
    if(status==401||status==403||status==409){stopSelf();}
    else if(status>=200&&status<300){
     consecutiveFailures.set(0);
     nextAllowedSendAt=0;
     try(java.io.InputStream in=conn.getInputStream()){
      java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();byte[] buffer=new byte[1024];int n;while((n=in.read(buffer))!=-1&&bytes.size()<16384)bytes.write(buffer,0,n);
      JSONObject data=new JSONObject(bytes.toString("UTF-8")).optJSONObject("data");
      if(data!=null){long last=data.optLong("lastSequence",currentSequence);sequence.updateAndGet(old->Math.max(old,last));if(data.optBoolean("duplicate")){update("Sampel lama diabaikan; menunggu lokasi baru");return;}}
     }
     update("Lokasi terkirim • "+java.text.DateFormat.getTimeInstance().format(new java.util.Date()));
    }else{
     int fails=consecutiveFailures.incrementAndGet();
     long backoffMs=Math.min(60000L,5000L*(1L<<Math.min(fails,4)));
     nextAllowedSendAt=System.currentTimeMillis()+backoffMs;
     update("Gagal kirim (HTTP "+status+"); mencoba ulang lokasi segar "+(backoffMs/1000)+" dtk");
    }
   }catch(Exception e){
    int fails=consecutiveFailures.incrementAndGet();
    long backoffMs=Math.min(60000L,5000L*(1L<<Math.min(fails,4)));
    nextAllowedSendAt=System.currentTimeMillis()+backoffMs;
    update("Koneksi bermasalah; mencoba ulang "+(backoffMs/1000)+" dtk");
   }finally{
    if(conn!=null)conn.disconnect();
    if(wakeLock!=null&&wakeLock.isHeld())try{wakeLock.release();}catch(Exception ignored){}
    sending.set(false);
   }
  });
 }
 @Override public void onProviderDisabled(String provider){update("GPS dinonaktifkan; aktifkan lokasi kendaraan");}
 @Override public void onProviderEnabled(String provider){}
 @Override public void onStatusChanged(String provider,int status,Bundle extras){}
 @Override public void onDestroy(){running=false;try{locationManager.removeUpdates(this);}catch(Exception ignored){}executor.shutdownNow();secret=null;stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();}
 @Override public IBinder onBind(Intent intent){return null;}
}
