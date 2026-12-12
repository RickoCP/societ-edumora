#!/usr/bin/env python3
"""Vendor-neutral IoT & Smart School Gate adapters for Edumora Move.

All adapters normalize raw hardware/bridge messages into Edumora Move's strict
telemetry JSON contract. Hardware integrations are advisory-only:
- NEVER release a child without physical officer verification.
- NEVER perform facial recognition on children.
- NEVER log raw personal identifiers, images, or device credentials.
"""

from typing import Any, Dict


def normalize_gps(raw: Dict[str, Any]) -> Dict[str, Any]:
    event: Dict[str, Any] = {
        "type": "GPS",
        "latitude": float(raw["latitude"]),
        "longitude": float(raw["longitude"]),
        "accuracy": max(0.0, min(10000.0, float(raw.get("accuracy", 25.0)))),
    }
    if raw.get("tripId"):
        event["tripId"] = str(raw["tripId"])[:120]
    return event


def normalize_cctv(raw: Dict[str, Any]) -> Dict[str, Any]:
    mapping = {
        "motion": "MOTION",
        "vehicle": "VEHICLE_DETECTED",
        "vehicle_detected": "VEHICLE_DETECTED",
        "offline": "CAMERA_OFFLINE",
        "camera_offline": "CAMERA_OFFLINE",
        "online": "CAMERA_ONLINE",
        "camera_online": "CAMERA_ONLINE",
    }
    code = mapping.get(str(raw.get("event", "")).strip().lower())
    if not code:
        raise ValueError("Unsupported CCTV event (biometric/face events prohibited)")
    return {"type": "CCTV", "event": code}


def normalize_nvr_vms(raw: Dict[str, Any]) -> Dict[str, Any]:
    allowed = {"RECORDING_OK", "STREAM_DEGRADED", "STORAGE_LOW", "MOTION_CLIP", "NVR_OFFLINE", "NVR_ONLINE"}
    ev = str(raw.get("event", "")).strip().upper()
    if ev not in allowed:
        raise ValueError("Unsupported NVR/VMS event")
    out: Dict[str, Any] = {"type": "NVR_VMS", "event": ev}
    if raw.get("channel") is not None:
        out["channel"] = str(raw["channel"])[:40]
    if raw.get("retentionHours") is not None:
        out["retentionHours"] = max(0, min(8760, int(raw["retentionHours"])))
    return out


def normalize_rfid(raw: Dict[str, Any]) -> Dict[str, Any]:
    uid = str(raw.get("uid") or raw.get("cardUid") or "").strip()
    if not uid or len(uid) > 128:
        raise ValueError("Invalid RFID UID")
    return {"type": "RFID", "uid": uid}


def normalize_anpr(raw: Dict[str, Any]) -> Dict[str, Any]:
    plate = str(raw.get("plate") or raw.get("licensePlate") or "").strip()[:30]
    confidence = float(raw.get("confidence", 0.0))
    if not plate or not (0.0 <= confidence <= 1.0):
        raise ValueError("Invalid ANPR payload")
    return {"type": "ANPR", "plate": plate, "confidence": round(confidence, 4)}


def normalize_parking(raw: Dict[str, Any]) -> Dict[str, Any]:
    occupied = int(raw["occupied"])
    if occupied < 0 or occupied > 500:
        raise ValueError("Parking occupied count out of bounds")
    return {"type": "PARKING", "occupied": occupied}


def normalize_gate_barrier(raw: Dict[str, Any]) -> Dict[str, Any]:
    state = str(raw.get("state", "")).strip().upper()
    trigger = str(raw.get("trigger", "OPERATOR")).strip().upper()
    if state not in {"OPEN", "CLOSED", "OBSTRUCTED", "FAULT"}:
        raise ValueError("Invalid gate barrier state")
    if trigger not in {"OPERATOR", "SENSOR", "MANUAL"}:
        trigger = "OPERATOR"
    return {"type": "GATE_BARRIER", "state": state, "trigger": trigger}


def normalize_mqtt_gateway(raw: Dict[str, Any]) -> Dict[str, Any]:
    status = str(raw.get("brokerStatus", "")).strip().upper()
    if status not in {"CONNECTED", "RECONNECTING", "DISCONNECTED"}:
        raise ValueError("Invalid MQTT broker status")
    nodes = max(0, min(500, int(raw.get("connectedNodes", 0))))
    out: Dict[str, Any] = {"type": "MQTT_GATEWAY", "brokerStatus": status, "connectedNodes": nodes}
    if raw.get("topicCount") is not None:
        out["topicCount"] = max(0, min(5000, int(raw["topicCount"])))
    return out


def normalize_esp32(raw: Dict[str, Any]) -> Dict[str, Any]:
    sensor = str(raw.get("sensorType", "")).strip().upper()
    if sensor not in {"ULTRASONIC_PARKING", "GATE_LOOP", "RFID_BRIDGE", "ENVIRONMENTAL"}:
        raise ValueError("Invalid ESP32 sensor type")
    value = float(raw["value"])
    out: Dict[str, Any] = {"type": "ESP32", "sensorType": sensor, "value": value}
    if raw.get("batteryPct") is not None:
        out["batteryPct"] = max(0.0, min(100.0, float(raw["batteryPct"])))
    if raw.get("rssi") is not None:
        out["rssi"] = max(-140.0, min(0.0, float(raw["rssi"])))
    return out


def normalize_led_signage(raw: Dict[str, Any]) -> Dict[str, Any]:
    state = str(raw.get("displayState", "")).strip().upper()
    if state not in {"ONLINE", "SYNCED", "ERROR"}:
        raise ValueError("Invalid LED signage state")
    count = max(0, min(500, int(raw.get("displayedQueueCount", 0))))
    out: Dict[str, Any] = {"type": "LED_SIGNAGE", "displayState": state, "displayedQueueCount": count}
    if raw.get("brightness") is not None:
        out["brightness"] = max(0, min(100, int(raw["brightness"])))
    return out


ADAPTERS = {
    "GPS": normalize_gps,
    "CCTV": normalize_cctv,
    "NVR_VMS": normalize_nvr_vms,
    "RFID": normalize_rfid,
    "ANPR": normalize_anpr,
    "PARKING": normalize_parking,
    "GATE_BARRIER": normalize_gate_barrier,
    "MQTT_GATEWAY": normalize_mqtt_gateway,
    "ESP32": normalize_esp32,
    "LED_SIGNAGE": normalize_led_signage,
}


def normalize_event(kind: str, raw: Dict[str, Any]) -> Dict[str, Any]:
    if kind not in ADAPTERS:
        raise ValueError(f"Unsupported adapter kind: {kind}")
    return ADAPTERS[kind](raw)
