# Edge gateway
Register each device in Edumora Move → Perangkat. GPS binds to one route; parking sensor must bind to a zone. The server stores only a credential hash.
Deploy the Python 3 gateway on a Raspberry Pi/industrial edge computer with reliable NTP, TLS and network. Put environment secrets in a restricted service environment file (never Git). Use the exact trusted HTTPS school/platform origin.

For GNSS hardware connected through GPSD (USB/UART modem; configure GPSD with its vendor settings):
```sh
python3 gateway.py --mode gpsd --kind GPS
```

For CCTV, RFID, ANPR or parking use the vendor's local event adapter to emit newline-delimited JSON into the gateway:
```sh
vendor-event-adapter | python3 gateway.py --mode stdin --kind CCTV
```
The vendor adapter is hardware-specific and not shipped for a particular brand. Examples of the normalized event format:
```json
{"type":"CCTV","event":"VEHICLE_DETECTED"}
{"type":"RFID","uid":"card-uid-from-reader"}
{"type":"ANPR","plate":"T 1234 XX","confidence":0.97}
{"type":"PARKING","occupied":2}
```
Choose the matching --kind and credentials; do not pipe the examples into production. Only CCTV events/status are integrated, not raw video or automatic facial recognition. An existing NVR/VMS must implement the local event-forwarding adapter. RFID cards match active school Smart Cards; ANPR matches today's pickup plate with confidence ≥85%; parking counters are advisory. Neither device evidence nor a camera event releases a student or advances a queue. CCTV feeds remain on the school's authenticated VMS; do not expose raw RTSP streams or include camera credentials in public URLs.

The HTTP endpoint is POST /api/v1/move-devices/{deviceId}/telemetry with Authorization: Bearer {secret}, JSON {sequence, at (milliseconds UTC), event}. Every request validates scope, kind, monotonic sequence, freshness and rate. GPS fixes are accepted only for active assigned journeys. The gateway uses default certificate verification and refuses redirects; old samples are dropped instead of building a location-history archive. 401/403 stops processing; 409 indicates no active trip. Device revocation is immediate server-side.
