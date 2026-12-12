export const formatPickupQR=(id:string,code:string)=>`EDUMORA:PICKUP:${id}:${code}`;
export function parsePickupQR(value:string,id:string){
 const parts=value.split(':');return parts.length===4&&parts[0]==='EDUMORA'&&parts[1]==='PICKUP'&&parts[2]===id&&/^[A-F0-9]{12}$/.test(parts[3])?parts[3]:null;
}
