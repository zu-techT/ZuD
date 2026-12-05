import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class SecureStorageService {
  static const String _tokenKey = 'dramora_auth_token_secure';
  static const String _legacyTokenKey = 'dramora_flutter_token';

  static final SecureStorageService _instance = SecureStorageService._internal();
  factory SecureStorageService() => _instance;
  SecureStorageService._internal();

  final FlutterSecureStorage _storage = const FlutterSecureStorage(
    aOptions: AndroidOptions(
      encryptedSharedPreferences: true,
    ),
    iOptions: IOSOptions(
      accessibility: KeychainAccessibility.first_unlock,
    ),
  );

  Future<void> saveToken(String token) async {
    await _storage.write(key: _tokenKey, value: token);
    try {
      final prefs = await SharedPreferences.getInstance();
      if (prefs.containsKey(_legacyTokenKey)) {
        await prefs.remove(_legacyTokenKey);
      }
    } catch (_) {}
  }

  Future<String?> getToken() async {
    String? token = await _storage.read(key: _tokenKey);
    if (token == null || token.isEmpty) {
      try {
        final prefs = await SharedPreferences.getInstance();
        final legacy = prefs.getString(_legacyTokenKey);
        if (legacy != null && legacy.isNotEmpty) {
          await _storage.write(key: _tokenKey, value: legacy);
          await prefs.remove(_legacyTokenKey);
          return legacy;
        }
      } catch (_) {}
    }
    return token;
  }

  Future<void> deleteToken() async {
    await _storage.delete(key: _tokenKey);
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_legacyTokenKey);
    } catch (_) {}
  }

  Future<void> clearAll() async {
    await _storage.deleteAll();
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_legacyTokenKey);
    } catch (_) {}
  }
}
