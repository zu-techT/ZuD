import 'dart:convert';
import 'dart:io';
import 'dart:async';
import 'package:http/http.dart' as http;
import '../core/constants/api_constants.dart';
import '../core/config/app_config.dart';
import '../models/user_model.dart';
import 'secure_storage_service.dart';

enum ApiErrorType {
  none,
  noInternet,
  serverUnavailable,
  invalidApiKey,
  unknown,
}

class ApiCheckResult {
  final bool isSuccess;
  final ApiErrorType errorType;
  final String message;
  final Map<String, dynamic>? config;

  const ApiCheckResult.success(this.config)
      : isSuccess = true,
        errorType = ApiErrorType.none,
        message = '';

  const ApiCheckResult.error(this.errorType, this.message)
      : isSuccess = false,
        config = null;
}

class DeviceLimitException implements Exception {
  final String message;
  final int maxScreens;
  final List<DeviceSession> activeDevices;

  DeviceLimitException({
    required this.message,
    required this.maxScreens,
    required this.activeDevices,
  });

  @override
  String toString() => message;
}

class ApiClient {
  static final ApiClient _instance = ApiClient._internal();
  factory ApiClient() => _instance;
  ApiClient._internal();

  final SecureStorageService _secureStorage = SecureStorageService();

  static String? activeProfileId;
  static bool isKidsMode = false;
  static int maxShortAdsPerDay = 5;
  static int adsWatchedToday = 0;

  Future<String?> getToken() => _secureStorage.getToken();
  Future<void> saveToken(String token) => _secureStorage.saveToken(token);
  Future<void> removeToken() => _secureStorage.deleteToken();

  Future<Map<String, String>> getHeaders() async {
    final token = await getToken();

    String deviceName = 'Mobile Device';
    String deviceType = 'mobile';
    try {
      if (Platform.isAndroid) {
        deviceName = 'Android Phone';
        deviceType = 'android';
      } else if (Platform.isIOS) {
        deviceName = 'Apple iPhone';
        deviceType = 'ios';
      } else if (Platform.isWindows) {
        deviceName = 'Windows PC';
        deviceType = 'browser';
      } else if (Platform.isMacOS) {
        deviceName = 'Mac Computer';
        deviceType = 'browser';
      } else if (Platform.isLinux) {
        deviceName = 'Linux PC';
        deviceType = 'browser';
      }
    } catch (_) {
      deviceName = 'Web Browser';
      deviceType = 'browser';
    }

    final map = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'x-api-key': AppConfig.apiAccessKey,
      'x-device-name': deviceName,
      'x-device-type': deviceType,
    };

    if (token != null && token.isNotEmpty) {
      map['Authorization'] = 'Bearer $token';
    }

    if (isKidsMode) {
      map['x-kids-mode'] = 'true';
    }

    if (activeProfileId != null && activeProfileId!.isNotEmpty) {
      map['x-profile-id'] = activeProfileId!;
    }

    return map;
  }

  Future<ApiCheckResult> checkApiHealth() async {
    final client = http.Client();
    try {
      final isOffline = await _checkIfCompletelyOffline();
      if (isOffline) {
        return const ApiCheckResult.error(
          ApiErrorType.noInternet,
          'No internet connection. Please connect to Wi-Fi or cellular data.',
        );
      }

      final url = Uri.parse('${ApiConstants.baseUrl}/health');
      final res = await client
          .get(url, headers: await getHeaders())
          .timeout(const Duration(seconds: 8));

      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        if (data['success'] == true) {
          final config = data['config'] as Map<String, dynamic>?;
          return ApiCheckResult.success(config);
        }
      } else if (res.statusCode == 401 || res.statusCode == 403) {
        return const ApiCheckResult.error(
          ApiErrorType.invalidApiKey,
          'Invalid or unauthorized Mobile API key. Please verify AppConfig settings.',
        );
      }

      return ApiCheckResult.error(
        ApiErrorType.serverUnavailable,
        'Server returned HTTP ${res.statusCode}. Please try again later.',
      );
    } on TimeoutException {
      return const ApiCheckResult.error(
        ApiErrorType.serverUnavailable,
        'Connection timed out. Server is taking too long to respond.',
      );
    } on SocketException {
      final isOffline = await _checkIfCompletelyOffline();
      if (isOffline) {
        return const ApiCheckResult.error(
          ApiErrorType.noInternet,
          'No internet connection detected.',
        );
      }
      return const ApiCheckResult.error(
        ApiErrorType.serverUnavailable,
        'Cannot reach streaming server. Please ensure the backend server is running.',
      );
    } catch (e) {
      return ApiCheckResult.error(ApiErrorType.unknown, e.toString());
    } finally {
      client.close();
    }
  }

  Future<bool> _checkIfCompletelyOffline() async {
    try {
      final result = await InternetAddress.lookup('google.com')
          .timeout(const Duration(seconds: 3));
      return result.isEmpty || result[0].rawAddress.isEmpty;
    } catch (_) {
      try {
        final result = await InternetAddress.lookup('cloudflare.com')
            .timeout(const Duration(seconds: 3));
        return result.isEmpty || result[0].rawAddress.isEmpty;
      } catch (_) {
        return true;
      }
    }
  }
}
