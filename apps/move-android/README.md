# Edumora Move Tracker (Android Native)

Native Android foreground location tracker for Edumora Move shuttle drivers.

## Toolchain & Build
- Android Studio, JDK 17, Android SDK 35, Gradle 8.9 (AGP 8.7.3).
- Debug APK: `gradle :app:assembleDebug`
- Release APK/AAB (signed via CI secret management — **never commit keystore or secrets**):
  ```bash
  export EDUMORA_ANDROID_KEYSTORE_PATH=/secure/ci/edumora-move-release.jks
  export EDUMORA_ANDROID_KEYSTORE_PASSWORD=...
  export EDUMORA_ANDROID_KEY_ALIAS=edumora-move
  export EDUMORA_ANDROID_KEY_PASSWORD=...
  gradle :app:assembleRelease
  ```
- Release builds enable R8/ProGuard code shrinking (`proguard-rules.pro`) and disable cleartext HTTP (`android:usesCleartextTraffic="false"`) & cloud backup (`android:allowBackup="false"`).

## Operational Workflow
1. Driver logs into Edumora, opens **Perangkat & IoT**, and registers a `NATIVE` device (only own account; credentials can be rotated anytime via **Rotasi Secret**).
2. Driver starts the assigned shuttle trip after physical safety checklist and copies the active **ID Trip**.
3. Enter HTTPS Edumora origin, Device ID, one-time Device Secret, and active Trip ID in the Android app while the vehicle is stationary. Permit Location & Notification permissions.
4. `TrackingService` runs as a `FOREGROUND_SERVICE_LOCATION` service with a persistent notification and bounded 7-second `PARTIAL_WAKE_LOCK` per network delivery so GPS updates continue reliably when the screen is off or the app is minimized.
5. Security invariants:
   - No silent auto-start (`START_NOT_STICKY`).
   - No secret persistence on disk (`FLAG_SECURE`, autofill disabled, secret cleared from memory on `onDestroy`).
   - No stale location backlog queue: intermittent network applies exponential backoff (5s–60s) and transmits only fresh fixes (`<= 45s`).
   - Server automatically stops tracking (`401/403/409`) when a trip ends or device credential is revoked/rotated.

## Physical Device Screen-Off & Minimized UAT Checklist (Required Before Fleet Rollout)
> **Status:** Source code, manifest, foreground location service, WakeLock, and secret-managed release signing are configured. Physical Android hardware UAT is required before fleet production rollout (no Android emulator/device runtime exists in CI sandbox).

1. **Android 14/15 Permissions:** Verify `ACCESS_FINE_LOCATION`, `FOREGROUND_SERVICE_LOCATION`, and `POST_NOTIFICATIONS` prompts; verify service refuses to run silently if denied.
2. **Screen-Off Test (15 min):** Start active trip, lock device screen for 15 minutes while moving, confirm server receives fresh updates (`locationFresh=true`, <=45s interval).
3. **App-Minimized Test (10 min):** Switch to Google Maps navigation while `TrackingService` runs in background; confirm continuous telemetry and visible foreground notification with **Hentikan** action.
4. **OEM Battery Policy Test (Samsung/Xiaomi/Oppo/Vivo):** Disable aggressive battery restriction for `id.edumora.move` and verify Doze mode does not stall `onLocationChanged`.
5. **Credential Revocation/Rotation Test:** Rotate or revoke device in Edumora dashboard; verify Android service stops itself on `401` within one update cycle.
6. **Trip Completion Test:** End trip in Edumora; verify Android service stops itself on `409 NO_ACTIVE_TRIP`.
