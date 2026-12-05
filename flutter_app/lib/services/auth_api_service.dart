import 'dart:convert';
import 'package:http/http.dart' as http;
import '../core/constants/api_constants.dart';
import '../models/user_model.dart';
import 'api_client.dart';

class AuthApiService {
  final ApiClient _client = ApiClient();

  Future<Map<String, dynamic>> register(String name, String email, String password) async {
    final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.register}');
    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode({'name': name, 'email': email, 'password': password}),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 201) {
      await _client.saveToken(data['token']);
      return data;
    } else {
      throw Exception(data['message'] ?? 'Registration failed');
    }
  }

  Future<Map<String, dynamic>> login(
    String email,
    String password, {
    String? kickDeviceId,
    bool force = false,
  }) async {
    final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.login}');
    final body = {
      'email': email,
      'password': password,
      if (kickDeviceId != null) 'kickDeviceId': kickDeviceId,
      if (force) 'force': true,
    };
    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode(body),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200) {
      await _client.saveToken(data['token']);
      return data;
    } else if (res.statusCode == 403 && data['deviceLimitReached'] == true) {
      final rawDevices = data['activeDevices'] as List? ?? [];
      throw DeviceLimitException(
        message: data['message'] ?? 'Device limit reached',
        maxScreens: data['maxScreens'] ?? 1,
        activeDevices: rawDevices
            .whereType<Map<String, dynamic>>()
            .map((d) => DeviceSession.fromJson(d))
            .toList(),
      );
    } else {
      throw Exception(data['message'] ?? 'Login failed');
    }
  }

  Future<Map<String, dynamic>> socialLogin({
    required String provider,
    required String socialId,
    required String name,
    required String email,
    String? idToken,
    String? accessToken,
  }) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/social');
    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode({
        'provider': provider,
        'socialId': socialId,
        'name': name,
        'email': email,
        if (idToken != null) 'idToken': idToken,
        if (accessToken != null) 'accessToken': accessToken,
      }),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200) {
      await _client.saveToken(data['token']);
      return data;
    } else {
      throw Exception(data['message'] ?? 'Social login failed');
    }
  }

  Future<String?> getOAuthUrl(String provider) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/$provider/url?platform=mobile');
    final res = await http.get(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true && data['url'] != null) {
      return data['url'] as String;
    } else {
      throw Exception(data['message'] ?? '$provider authentication is not configured in Admin Settings.');
    }
  }

  Future<Map<String, dynamic>> phoneLogin(String phoneNumber, String otpCode) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/phone');
    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode({
        'phoneNumber': phoneNumber,
        'otpCode': otpCode,
      }),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200) {
      await _client.saveToken(data['token']);
      return data;
    } else {
      throw Exception(data['message'] ?? 'Phone verification failed');
    }
  }

  Future<UserModel> getMe() async {
    final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.me}');
    final res = await http.get(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return UserModel.fromJson(data['data']);
    } else {
      throw Exception(data['message'] ?? 'Failed to get user profile');
    }
  }

  Future<UserModel> updateProfile({
    String? name,
    String? avatar,
    String? preferredLanguage,
    String? oldPassword,
    String? newPassword,
    String? currentPassword,
  }) async {
    final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.updateProfile}');
    final body = <String, dynamic>{};
    if (name != null && name.isNotEmpty) body['name'] = name;
    if (avatar != null && avatar.isNotEmpty) body['avatar'] = avatar;
    if (preferredLanguage != null && preferredLanguage.isNotEmpty) {
      body['preferredLanguage'] = preferredLanguage;
    }
    final effectiveOldPassword = oldPassword ?? currentPassword;
    if (effectiveOldPassword != null && effectiveOldPassword.isNotEmpty) {
      body['oldPassword'] = effectiveOldPassword;
    }
    if (newPassword != null && newPassword.isNotEmpty) {
      body['newPassword'] = newPassword;
    }

    final res = await http.put(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode(body),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return UserModel.fromJson(data['data']);
    } else {
      throw Exception(data['message'] ?? 'Failed to update profile');
    }
  }

  Future<Map<String, dynamic>> getDevices() async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/devices');
    final res = await http.get(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return data['data'] ?? {};
    } else {
      throw Exception(data['message'] ?? 'Failed to fetch active devices');
    }
  }

  Future<bool> revokeDevice(String deviceId) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/devices/$deviceId');
    final res = await http.delete(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    return res.statusCode == 200 && data['success'] == true;
  }

  Future<bool> revokeAllOtherDevices() async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/devices');
    final res = await http.delete(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    return res.statusCode == 200 && data['success'] == true;
  }

  Future<bool> deleteAccount({String? password}) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/account');
    final res = await http.delete(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode({'password': password ?? ''}),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      await _client.removeToken();
      return true;
    } else {
      throw Exception(data['message'] ?? 'Failed to delete account');
    }
  }

  Future<Map<String, dynamic>> forgotPassword(String email) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/forgotpassword');
    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode({'email': email.trim().toLowerCase()}),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return data;
    } else {
      throw Exception(data['message'] ?? 'Failed to send password reset email');
    }
  }
}
