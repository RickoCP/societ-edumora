import http from 'k6/http';
import {check,sleep} from 'k6';
export const options={scenarios:{tenant_peaks:{executor:'ramping-vus',startVUs:0,stages:[{duration:'15s',target:10},{duration:'30s',target:30},{duration:'15s',target:0}]}},thresholds:{http_req_failed:['rate<0.01'],http_req_duration:['p(95)<1500'],checks:['rate==1']}};
const base=__ENV.EDUMORA_BASE_URL;
http.setResponseCallback(http.expectedStatuses(200,403));
const tenants=JSON.parse(__ENV.EDUMORA_LOAD_TENANTS||'[]');
if(!base||tenants.length<2)throw Error('Use staging URL and JSON array of at least two distinct tenant tokens and school IDs');
export default function(){
 const index=__VU%tenants.length,a=tenants[index],b=tenants[(index+1)%tenants.length];
 const headers={Authorization:'Bearer '+a.token};
 const own=http.get(base+'/api/v1/schools',{headers});
 check(own,{'own school listed':r=>r.status===200&&JSON.parse(r.body).data.some(s=>s.id===a.schoolId),'other tenant not listed':r=>r.status===200&&!JSON.parse(r.body).data.some(s=>s.id===b.schoolId)});
 const other=http.get(base+'/api/v1/schools/'+b.schoolId+'/students',{headers});
 check(other,{'cross-tenant access refused':r=>r.status===403});sleep(1);
}
