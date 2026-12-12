#!/usr/bin/env python3
"""Contract tests for Edumora Move IoT & Smart School Gate edge adapters."""
import unittest
from adapters import normalize_event, ADAPTERS
from gateway import Gateway


class TestMoveEdgeAdapters(unittest.TestCase):
    def test_all_adapter_kinds_normalize(self):
        samples = {
            "GPS": {"latitude": -6.2, "longitude": 106.8, "accuracy": 12.5, "tripId": "trip-1"},
            "CCTV": {"event": "vehicle_detected"},
            "NVR_VMS": {"event": "RECORDING_OK", "channel": "CAM-GATE-1", "retentionHours": 168},
            "RFID": {"cardUid": "RFID-009911"},
            "ANPR": {"licensePlate": "B 1234 EDU", "confidence": 0.94},
            "PARKING": {"occupied": 4},
            "GATE_BARRIER": {"state": "OPEN", "trigger": "OPERATOR"},
            "MQTT_GATEWAY": {"brokerStatus": "CONNECTED", "connectedNodes": 6, "topicCount": 18},
            "ESP32": {"sensorType": "ULTRASONIC_PARKING", "value": 42.5, "batteryPct": 88, "rssi": -62},
            "LED_SIGNAGE": {"displayState": "SYNCED", "displayedQueueCount": 5, "brightness": 80},
        }
        self.assertEqual(set(samples.keys()), set(ADAPTERS.keys()))
        for kind, raw in samples.items():
            out = normalize_event(kind, raw)
            self.assertEqual(out["type"], kind)

    def test_cctv_rejects_biometric_or_unknown_events(self):
        with self.assertRaises(ValueError):
            normalize_event("CCTV", {"event": "FACE_RECOGNIZED"})

    def test_gateway_enforces_https_and_credential_format(self):
        valid_secret = "move_" + ("a" * 64)
        gw = Gateway("https://school.edumora.id", "dev_01", valid_secret)
        self.assertTrue(gw.url.endswith("/api/v1/move-devices/dev_01/telemetry"))
        with self.assertRaises(ValueError):
            Gateway("http://school.edumora.id", "dev_01", valid_secret)
        with self.assertRaises(ValueError):
            Gateway("https://user:pass@school.edumora.id", "dev_01", valid_secret)
        with self.assertRaises(ValueError):
            Gateway("https://school.edumora.id", "dev_01", "invalid_secret")

    def test_invalid_gate_and_esp32_rejected(self):
        with self.assertRaises(ValueError):
            normalize_event("GATE_BARRIER", {"state": "AUTO_RELEASE_CHILD"})
        with self.assertRaises(ValueError):
            normalize_event("ESP32", {"sensorType": "UNKNOWN", "value": 1})


if __name__ == "__main__":
    unittest.main()
