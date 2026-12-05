# Dramora - Flutter Mobile App (iOS & Android)

Dramora Flutter is a 100% native mobile & tablet application built with **Dart & Flutter**, featuring a cinematic streaming interface, native hardware-accelerated video playback, and complete integration with the Dramora Node.js REST API.

## 🚀 Features

- **100% Pure Flutter (Dart)**: No WebViews, no HTML wrappers.
- **Hardware-Accelerated Video Player**: Built with `chewie` & `video_player` supporting MP4, HLS (.m3u8), and landscape fullscreen controls.
- **Hero Carousel Banner**: Smooth auto-sliding featured movies with trailer preview.
- **SaaS Subscriptions**: In-app tier selection (Free, Standard, VIP Ultra 4K).
- **Authentication**: JWT token authentication with auto-login (`shared_preferences`).
- **State Management**: Built with `provider` for clean MVVM separation.
- **Responsive Layout**: Designed for phones, foldables, and tablets.

## 📱 How to Run

1. Open a terminal in `flutter_app/`:
   ```bash
   flutter pub get
   ```

2. Configure your Backend API IP in `lib/core/constants/api_constants.dart`:
   - Android Emulator: `http://10.0.2.2:5000/api/v1`
   - Real Device (Wi-Fi): `http://YOUR_LOCAL_IP:5000/api/v1`
   - Production Server: `https://your-domain.com/api/v1`

3. Run on your connected device or emulator:
   ```bash
   flutter run
   ```

4. Build Release APK / App Bundle:
   ```bash
   flutter build apk --release
   flutter build appbundle --release
   ```
