import type {MoveScope,Coordinates} from './move-model.ts';
export type MoveDeviceKind='GPS'|'NATIVE'|'CCTV'|'NVR_VMS'|'RFID'|'ANPR'|'PARKING'|'GATE_BARRIER'|'MQTT_GATEWAY'|'ESP32'|'LED_SIGNAGE';
export const MOVE_DEVICE_KINDS:readonly MoveDeviceKind[]=['GPS','NATIVE','CCTV','NVR_VMS','RFID','ANPR','PARKING','GATE_BARRIER','MQTT_GATEWAY','ESP32','LED_SIGNAGE'];
export type DeviceHealthStatus='ONLINE'|'DEGRADED'|'OFFLINE'|'NEVER_SEEN'|'REVOKED';
export interface MoveDevice extends MoveScope {
 name:string;kind:MoveDeviceKind;keyHash:string;active:boolean;routeId?:string;zoneId?:string;viewerUrl?:string;driverId?:string;createdAt:string;lastSeenAt?:number;lastSequence:number;
}
export interface MoveDeviceEvent extends MoveScope {
 deviceId:string;kind:MoveDeviceKind;at:number;sequence:number;payload:Record<string,unknown>;
}
export interface MoveFare extends MoveScope {routeId:string;monthlyAmount:number;active:boolean;updatedAt:string}
export type ShuttlePackageType='ROUND_TRIP'|'PICKUP_ONLY'|'DROPOFF_ONLY';
export function calculatePackageAmount(monthlyRoundTripAmount:number,packageType:ShuttlePackageType='ROUND_TRIP',zoneSurcharge=0){
 const factor=packageType==='ROUND_TRIP'?1:0.6;
 const base=Math.max(500,Math.round((monthlyRoundTripAmount*factor)/500)*500);
 return Math.min(10000000,Math.max(500,base+Math.max(0,Math.round(zoneSurcharge))));
}
export function deviceHealthStatus(d:MoveDevice,now=Date.now()):DeviceHealthStatus{
 if(!d.active)return 'REVOKED';
 if(!d.lastSeenAt)return 'NEVER_SEEN';
 const age=now-d.lastSeenAt;
 if(age<=120000)return 'ONLINE';
 if(age<=600000)return 'DEGRADED';
 return 'OFFLINE';
}
export interface MovePayment extends MoveScope {
 studentId:string;guardianUserId:string;routeId:string;period:string;amount:number;createdAt:string;
 status:'PENDING'|'PAID'|'CANCELLED'|'REVIEW';checkoutState:'CREATING'|'READY'|'UNKNOWN';paymentUrl?:string;providerStatus?:string;checkedAt?:string;paidAt?:string;
}
export interface MoveOfflineReceipt extends MoveScope {userId:string;clientId:string;fingerprint:string;createdAt:string;result:'APPLIED'|'ALREADY_APPLIED'|'CONFLICT'}
export interface MoveTrafficEstimate extends MoveScope {tripId:string;studentId:string;target:Coordinates;origin:Coordinates;routeFingerprint:string;distanceMeters:number;durationSeconds:number;staticSeconds:number;updatedAt:number}
