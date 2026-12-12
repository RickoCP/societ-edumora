# Edumora Move Tracker (Android native)
Android Studio, JDK 17, Android SDK 35, Gradle 8.9 (AGP 8.7.3).
Open this folder in Android Studio, sync Gradle, build debug APK (`gradle :app:assembleDebug`).
Production distribution requires signing and device/permission testing; never commit a signing key.

1. Driver logs into Edumora and opens **Perangkat**, registers a NATIVE device (only own account).
2. Start the assigned shuttle trip after physical checklist, copy trip ID from active trip.
3. Enter HTTPS Edumora origin, device ID, secret and trip ID in the Android app. Permit location and notifications. Start while stationary.
4. A native location foreground service continues when screen is off or app is minimized. Stop via notification or app before leaving the vehicle. Server rejects telemetry for an ended trip or revoked device.
5. No silent auto-start, no token persistence, no historical location queue. If process is killed, operator explicitly starts again. An intermittent network drops stale samples and transmits a fresh fix after recovery.
6. The browser remains a foreground-only fallback. Test physical device/background behavior, Android OEM battery policies, accuracy and TLS in staging before fleet rollout.
