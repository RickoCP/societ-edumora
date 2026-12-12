package id.edumora.move;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.text.InputType;
import android.view.WindowManager;
import android.widget.*;
import java.net.URI;

public class MainActivity extends Activity {
 private EditText origin,device,secret,trip;
 private TextView status;
 @Override public void onCreate(Bundle saved) {
  super.onCreate(saved);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);layout.setPadding(32,32,32,32);
  TextView title=new TextView(this);title.setText("Edumora Move Tracker");title.setTextSize(24);layout.addView(title);
  TextView intro=new TextView(this);intro.setText("Gunakan saat kendaraan berhenti. Mulai trip di Edumora, lalu masukkan ID trip aktif dan kredensial perangkat native. Tracking berjalan dengan notifikasi hingga dihentikan atau trip berakhir.");layout.addView(intro);
  origin=field(layout,"URL sekolah HTTPS",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_URI);
  device=field(layout,"ID perangkat",InputType.TYPE_CLASS_TEXT);
  secret=field(layout,"Secret perangkat",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
  trip=field(layout,"ID trip aktif",InputType.TYPE_CLASS_TEXT);
  Button start=new Button(this);start.setText("Mulai tracking");layout.addView(start);
  Button stop=new Button(this);stop.setText("Hentikan tracking");layout.addView(stop);
  status=new TextView(this);layout.addView(status);
  start.setOnClickListener(v->requestStart());
  stop.setOnClickListener(v->{stopService(new Intent(this,TrackingService.class));status.setText("Permintaan penghentian dikirim.");});
  ScrollView scroll=new ScrollView(this);scroll.addView(layout);setContentView(scroll);
 }
 private EditText field(LinearLayout layout,String hint,int inputType){
  EditText e=new EditText(this);e.setHint(hint);e.setInputType(inputType);e.setSingleLine(true);e.setSaveEnabled(false);if(Build.VERSION.SDK_INT>=26)e.setImportantForAutofill(EditText.IMPORTANT_FOR_AUTOFILL_NO);layout.addView(e);return e;
 }
 private boolean locationGranted(){return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED||checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED;}
 private void requestStart(){
  if(!locationGranted()){requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},10);return;}
  if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
   requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},11);return;
  }
  startTracking();
 }
 @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] results){
  super.onRequestPermissionsResult(requestCode,permissions,results);
  // Require location and notification permission rather than hiding active tracking.
  if(requestCode==10&&locationGranted()){requestStart();return;}
  if(requestCode==11&&results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED){startTracking();return;}
  status.setText("Izin lokasi dan notifikasi diperlukan untuk tracking.");
 }
 private void startTracking(){
  String base=origin.getText().toString().trim(),d=device.getText().toString().trim(),key=secret.getText().toString().trim(),t=trip.getText().toString().trim();
  try{
   URI url=new URI(base);
   if(!"https".equals(url.getScheme())||url.getHost()==null||url.getUserInfo()!=null||url.getQuery()!=null||url.getFragment()!=null||!(url.getPath().isEmpty()||url.getPath().equals("/")))throw new IllegalArgumentException();
   if(!d.matches("[A-Za-z0-9_-]{1,120}")||!t.matches("[A-Za-z0-9_-]{1,120}")||!key.matches("move_[a-f0-9]{64}"))throw new IllegalArgumentException();
   Intent i=new Intent(this,TrackingService.class).putExtra("origin",base.replaceAll("/+$","")).putExtra("device",d).putExtra("secret",key).putExtra("trip",t);
   startForegroundService(i);secret.setText("");status.setText("Permintaan tracking dikirim. Pantau notifikasi untuk status pengiriman.");
  }catch(Exception e){status.setText("URL HTTPS, ID perangkat, ID trip atau secret tidak valid; tracking tidak dimulai.");}
 }
}
