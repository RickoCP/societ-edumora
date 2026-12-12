#!/usr/bin/env python3
"""Edumora Move edge gateway. Stdlib only, HTTPS, scoped device credential."""
import argparse
from datetime import datetime
import json
import os
import socket
import ssl
import sys
import time
import urllib.request
import urllib.error
from urllib.parse import urlsplit

from adapters import ADAPTERS, normalize_event

SUPPORTED_KINDS = tuple(ADAPTERS.keys())


def ms():
    return int(time.time() * 1000)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Gateway:
    def __init__(self, origin, device, secret):
        base = urlsplit(origin)
        if base.scheme != "https" or not base.hostname or base.username or base.password or base.path not in ("", "/") or base.query or base.fragment:
            raise ValueError("Use the trusted Edumora HTTPS origin")
        if not device or any(c not in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_" for c in device):
            raise ValueError("Invalid device ID")
        if len(secret) != 69 or not secret.startswith("move_") or any(c not in "0123456789abcdef" for c in secret[5:]):
            raise ValueError("Invalid device credential")
        self.url = origin.rstrip("/") + "/api/v1/move-devices/" + device + "/telemetry"
        self.secret = secret
        self.seq = ms()
        self.opener = urllib.request.build_opener(NoRedirect(), urllib.request.HTTPSHandler(context=ssl.create_default_context()))

    def send(self, event):
        self.seq = max(self.seq + 1, ms())
        at = event.pop("_fixAt", ms())
        body = json.dumps({"sequence": self.seq, "at": at, "event": event}).encode()
        req = urllib.request.Request(self.url, data=body, headers={"Authorization": "Bearer " + self.secret, "Content-Type": "application/json"}, method="POST")
        for attempt in range(3):
            try:
                with self.opener.open(req, timeout=6) as response:
                    result = json.load(response)
                    # Recover from clock regression without storing location history.
                    self.seq = max(self.seq, int(result.get("data", {}).get("lastSequence", self.seq)))
                    print("Accepted or duplicate event", flush=True)
                    return True
            except urllib.error.HTTPError as error:
                if error.code in (401, 403):
                    raise SystemExit("Device revoked, rotated, or credentials invalid")
                if error.code in (400, 409):
                    print("Event rejected or no active trip; waiting for a new event", file=sys.stderr)
                    return False
                if error.code == 429:
                    time.sleep(5)
                elif error.code < 500:
                    return False
            except (OSError, ValueError):
                pass
            time.sleep(2 ** attempt)
        print("Delivery unavailable; discard stale event", file=sys.stderr)
        return False


def gpsd_events():
    """Read live GPS fixes via a local GPSD daemon attached to a GNSS modem."""
    while True:
        try:
            with socket.create_connection(("127.0.0.1", 2947), timeout=15) as sock:
                sock.sendall(b'?WATCH={"enable":true,"json":true};\n')
                last = 0
                with sock.makefile("r", encoding="utf-8") as stream:
                    for line in stream:
                        try:
                            fix = json.loads(line)
                            if fix.get("class") != "TPV" or fix.get("mode", 0) < 2 or ms() - last < 5000:
                                continue
                            lat, lon = float(fix["lat"]), float(fix["lon"])
                            accuracy = max(float(fix.get("epx", 100)), float(fix.get("epy", 100)))
                            fix_at = int(datetime.fromisoformat(fix["time"].replace("Z", "+00:00")).timestamp() * 1000)
                            if abs(ms() - fix_at) > 45000:
                                continue
                            yield {"type": "GPS", "latitude": lat, "longitude": lon, "accuracy": accuracy, "_fixAt": fix_at}
                            last = ms()
                        except (ValueError, KeyError, TypeError):
                            continue
        except OSError:
            time.sleep(5)


def stdin_events(kind):
    """One vendor-normalized or raw adapter JSON event per line; no images, video or raw identifiers logged."""
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            raw = json.loads(line)
            if not isinstance(raw, dict):
                raise ValueError("payload must be JSON object")
            event = normalize_event(kind, raw)
            yield event
        except (ValueError, KeyError, TypeError):
            print("Invalid local event", file=sys.stderr)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["gpsd", "stdin"], required=True)
    p.add_argument("--kind", choices=SUPPORTED_KINDS, default="GPS")
    args = p.parse_args()
    if args.mode == "gpsd" and args.kind != "GPS":
        p.error("GPSD requires GPS kind")
    gateway = Gateway(os.environ["EDUMORA_ORIGIN"], os.environ["MOVE_DEVICE_ID"], os.environ["MOVE_DEVICE_SECRET"])
    for event in gpsd_events() if args.mode == "gpsd" else stdin_events(args.kind):
        gateway.send(event)
        time.sleep(1.5 if args.kind == "GPS" else .3)


if __name__ == "__main__":
    main()
