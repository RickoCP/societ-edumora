# Edumora Move Edge Gateway & IoT Adapters

Lightweight Python 3 stdlib-only edge gateway (`gateway.py`) and vendor-neutral normalization adapters (`adapters.py`) for connecting school gate and vehicle hardware to Edumora Move over HTTPS.

## Supported Device Kinds & Telemetry Contracts
| Kind | Adapter Function | Sample Normalized Event | Safety Constraint |
| --- | --- | --- | --- |
| `GPS` | `normalize_gps` / `--mode gpsd` | `{"type":"GPS","latitude":-6.2,"longitude":106.8,"accuracy":10}` | Active trip only; no historical GPS retained on server. |
| `CCTV` | `normalize_cctv` | `{"type":"CCTV","event":"VEHICLE_DETECTED"}` | Operational events only; biometric/face events rejected. |
| `NVR_VMS` | `normalize_nvr_vms` | `{"type":"NVR_VMS","event":"RECORDING_OK","channel":"CAM-1","retentionHours":168}` | Authenticated HTTPS console link only; no embedded passwords. |
| `RFID` | `normalize_rfid` | `{"type":"RFID","uid":"RFID-009911"}` | Advisory match only; never releases child without physical verification. |
| `ANPR` | `normalize_anpr` | `{"type":"ANPR","plate":"B 1234 EDU","confidence":0.95}` | Raw plate never stored on server; advisory match only. |
| `PARKING` | `normalize_parking` | `{"type":"PARKING","occupied":4}` | Bound to active pickup zone. |
| `GATE_BARRIER` | `normalize_gate_barrier` | `{"type":"GATE_BARRIER","state":"OPEN","trigger":"OPERATOR"}` | Fault/obstruction raises dashboard alert. |
| `MQTT_GATEWAY` | `normalize_mqtt_gateway` | `{"type":"MQTT_GATEWAY","brokerStatus":"CONNECTED","connectedNodes":6}` | Monitors local broker bridge health. |
| `ESP32` | `normalize_esp32` | `{"type":"ESP32","sensorType":"ULTRASONIC_PARKING","value":42.5,"batteryPct":88,"rssi":-62}` | Low battery (<20%) surfaces dashboard alert. |
| `LED_SIGNAGE` | `normalize_led_signage` | `{"type":"LED_SIGNAGE","displayState":"SYNCED","displayedQueueCount":5,"brightness":80}` | Confirms gate signage display sync health. |

## Usage
```bash
export EDUMORA_ORIGIN="https://app.edumora.id"
export MOVE_DEVICE_ID="<device-uuid>"
export MOVE_DEVICE_SECRET="move_<64-hex>"

# GPSD GNSS hardware tracker
python3 integrations/move-edge/gateway.py --mode gpsd --kind GPS

# Local bridge / MQTT / ESP32 / RFID / ANPR / Gate / NVR / LED JSON lines via stdin
python3 integrations/move-edge/gateway.py --mode stdin --kind GATE_BARRIER
```

## Contract Verification
```bash
python3 -m py_compile integrations/move-edge/adapters.py integrations/move-edge/gateway.py
python3 integrations/move-edge/test_gateway.py
```

> **Hardware UAT Disclaimer:** Software telemetry contracts, HTTPS origin enforcement, replay monotonicity, credential rotation/revocation, and adapter normalization are verified by automated contract tests. Physical vendor hardware (GPSD modems, IP cameras/NVR, Wiegand RFID readers, ANPR cameras, ESP32 nodes, gate barriers, and LED boards) requires on-site staging UAT before production cutover.
