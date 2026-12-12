import type {MoveScope,Coordinates} from './move-model.ts';
export type MoveDeviceKind='GPS'|'NATIVE'|'CCTV'|'RFID'|'ANPR'|'PARKING';
export interface MoveDevice extends MoveScope {
 name:string;kind:MoveDeviceKind;keyHash:string;active:boolean;routeId?:string;zoneId?:string;viewerUrl?:string;driverId?:string;createdAt:string;lastSeenAt?:number;lastSequence:number;
}
export interface MoveDeviceEvent extends MoveScope {
 deviceId:string;kind:MoveDeviceKind;at:number;sequence:number;payload:Record<string,unknown>;
}
export interface MoveFare extends MoveScope {routeId:string;monthlyAmount:number;active:boolean;updatedAt:string}
export interface MovePayment extends MoveScope {
 studentId:string;guardianUserId:string;routeId:string;period:string;amount:number;createdAt:string;
 status:'PENDING'|'PAID'|'CANCELLED'|'REVIEW';checkoutState:'CREATING'|'READY'|'UNKNOWN';paymentUrl?:string;providerStatus?:string;checkedAt?:string;paidAt?:string;
}
export interface MoveOfflineReceipt extends MoveScope {userId:string;clientId:string;fingerprint:string;createdAt:string;result:'APPLIED'|'ALREADY_APPLIED'|'CONFLICT'}
export interface MoveTrafficEstimate extends MoveScope {tripId:string;studentId:string;target:Coordinates;origin:Coordinates;routeFingerprint:string;distanceMeters:number;durationSeconds:number;staticSeconds:number;updatedAt:number}
