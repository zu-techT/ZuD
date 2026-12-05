class AppConfig {
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://zud-production.up.railway.app/api/v1',
  );
  static const String apiAccessKey = String.fromEnvironment(
    'API_ACCESS_KEY',
    defaultValue: 'dramora_u9mx9d9h3mt5wyvw6',
  );
  static const String appName = 'Dramora';
  static const String appVersion = '1.1.0';
  static const int appVersionCode = 2;
  static const String appPackageName = 'com.devsnaplix.dramora';
  static const String defaultQuality = '4K UHD';
  static const bool autoPlay = true;

  static String get serverOrigin =>
      apiBaseUrl.replaceAll(RegExp(r'/api/v1/?$'), '');

  static String resolveImageUrl(String? path) {
    if (path == null || path.trim().isEmpty) {
      return '$serverOrigin/placeholder-poster.svg';
    }
    final trimmed = path.trim();
    String url;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      url = trimmed;
    } else {
      final cleanPath = trimmed.startsWith('/') ? trimmed : '/$trimmed';
      url = '$serverOrigin$cleanPath';
    }
    try {
      return Uri.encodeFull(url);
    } catch (_) {
      return url;
    }
  }

  static String resolveMediaUrl(String? path) {
    if (path == null || path.trim().isEmpty) return '';
    final trimmed = path.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    if (trimmed.startsWith('/data/') ||
        trimmed.startsWith('/storage/') ||
        trimmed.startsWith('file://') ||
        RegExp(r'^[a-zA-Z]:[\\/]').hasMatch(trimmed)) {
      return trimmed;
    }
    final cleanPath = trimmed.startsWith('/') ? trimmed : '/$trimmed';
    final url = '$serverOrigin$cleanPath';
    try {
      return Uri.encodeFull(url);
    } catch (_) {
      return url;
    }
  }
}
