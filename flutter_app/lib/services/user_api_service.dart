import 'dart:convert';
import 'package:http/http.dart' as http;
import '../core/constants/api_constants.dart';
import '../models/user_model.dart';
import '../models/plan_model.dart';
import 'api_client.dart';

class UserApiService {
  final ApiClient _client = ApiClient();

  Future<List<UserProfile>> getProfiles() async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/profiles');
    final res = await http.get(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      final list = data['data'] as List? ?? [];
      return list.map((p) => UserProfile.fromJson(p)).toList();
    } else {
      throw Exception(data['message'] ?? 'Failed to load user profiles');
    }
  }

  Future<UserProfile> createProfile({
    required String name,
    required String avatar,
    bool isKids = false,
    String? pin,
  }) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/profiles');
    final body = <String, dynamic>{
      'name': name,
      'avatar': avatar,
      'isKids': isKids,
    };
    if (pin != null && pin.isNotEmpty) body['pin'] = pin;

    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode(body),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 201 && data['success'] == true) {
      return UserProfile.fromJson(data['data']);
    } else {
      throw Exception(data['message'] ?? 'Failed to create profile');
    }
  }

  Future<UserProfile> updateProfileItem({
    required String profileId,
    String? name,
    String? avatar,
    bool? isKids,
    String? pin,
    bool removePin = false,
  }) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/profiles/$profileId');
    final body = <String, dynamic>{};
    if (name != null) body['name'] = name;
    if (avatar != null) body['avatar'] = avatar;
    if (isKids != null) body['isKids'] = isKids;
    if (removePin) {
      body['removePin'] = true;
    } else if (pin != null && pin.isNotEmpty) {
      body['pin'] = pin;
    }

    final res = await http.put(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode(body),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return UserProfile.fromJson(data['data']);
    } else {
      throw Exception(data['message'] ?? 'Failed to update profile');
    }
  }

  Future<bool> deleteProfileItem(String profileId) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/profiles/$profileId');
    final res = await http.delete(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return true;
    } else {
      throw Exception(data['message'] ?? 'Failed to delete profile');
    }
  }

  Future<bool> verifyProfilePin(String profileId, String pin) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/profiles/$profileId/verify-pin');
    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode({'pin': pin}),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return data['valid'] == true;
    } else {
      throw Exception(data['message'] ?? 'Failed to verify PIN');
    }
  }

  Future<List<Map<String, dynamic>>> getWatchlist() async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/auth/watchlist');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return List<Map<String, dynamic>>.from(data['data'] ?? []);
      }
    } catch (_) {}
    return [];
  }

  Future<Map<String, dynamic>> addToWatchlistMap(String itemId, String itemType) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/watchlist');
    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode({'mediaId': itemId, 'mediaType': itemType}),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 200 && data['success'] == true) {
      return data;
    } else {
      throw Exception(data['message'] ?? 'Failed to add item to watchlist');
    }
  }

  Future<bool> addToWatchlist(String itemId, String itemType) async {
    final res = await addToWatchlistMap(itemId, itemType);
    return res['success'] == true;
  }

  Future<bool> removeFromWatchlist(String id) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/auth/watchlist/$id');
    final res = await http.delete(url, headers: await _client.getHeaders());
    final data = jsonDecode(res.body);
    return res.statusCode == 200 && data['success'] == true;
  }

  Future<Map<String, dynamic>> checkInWatchlistMap(String itemId, String itemType) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/auth/watchlist/check?mediaId=$itemId&mediaType=$itemType');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return data;
      }
    } catch (_) {}
    return {'inWatchlist': false};
  }

  Future<bool> checkInWatchlist(String itemId) async {
    final res = await checkInWatchlistMap(itemId, 'movie');
    return res['inWatchlist'] == true;
  }

  Future<Map<String, dynamic>?> toggleLike(String profileId, String mediaId, String mediaType) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/auth/profile/$profileId/like');
      final res = await http.post(
        url,
        headers: await _client.getHeaders(),
        body: jsonEncode({'mediaId': mediaId, 'mediaType': mediaType}),
      );
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return data['data'];
      }
    } catch (_) {}
    return null;
  }

  Future<void> saveWatchProgress(String profileId, Map<String, dynamic> progressData) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/auth/profile/$profileId/watch-progress');
      await http.post(
        url,
        headers: await _client.getHeaders(),
        body: jsonEncode(progressData),
      );
    } catch (_) {}
  }

  Future<List<dynamic>> getWatchProgress(String profileId) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/auth/profile/$profileId/watch-progress');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return data['data'] ?? [];
      }
    } catch (_) {}
    return [];
  }

  Future<void> removeWatchProgress(String profileId, String mediaId) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/auth/profile/$profileId/watch-progress/$mediaId');
      await http.delete(url, headers: await _client.getHeaders());
    } catch (_) {}
  }

  Future<List<PlanModel>> getPlans() async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.plans}');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        final List list = data['data'] ?? [];
        return list.map((item) => PlanModel.fromJson(item)).toList();
      }
    } catch (_) {}
    return [];
  }

  Future<Map<String, dynamic>?> createCheckoutSession(String planId, String gateway) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/payments/create-checkout-session');
      final res = await http.post(
        url,
        headers: await _client.getHeaders(),
        body: jsonEncode({'planId': planId, 'gateway': gateway}),
      );
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return data['data'];
      }
    } catch (_) {}
    return null;
  }

  Future<Map<String, dynamic>> verifyStripeSession(String sessionId) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/payments/verify-stripe?sessionId=$sessionId');
    final res = await http.get(url, headers: await _client.getHeaders());
    return jsonDecode(res.body);
  }

  Future<bool> subscribe(String planId) async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}${ApiConstants.subscribe}');
      final res = await http.post(
        url,
        headers: await _client.getHeaders(),
        body: jsonEncode({'planId': planId}),
      );
      final data = jsonDecode(res.body);
      return res.statusCode == 200 && data['success'] == true;
    } catch (_) {
      return false;
    }
  }

  Future<Map<String, dynamic>> submitOfflinePayment({
    required String planId,
    String? method,
    String? methodName,
    String? methodLogo,
    String? transactionReference,
    String? receiptUrl,
    String? senderName,
    String? notes,
    String? receiptImageUrl,
    String? bankAccountName,
    String? transferReference,
    String? userNotes,
  }) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/payments/offline-request');
    final effectiveReceipt = receiptUrl ?? receiptImageUrl ?? '';
    final effectiveRef = transactionReference ?? transferReference ?? '';
    final effectiveSender = senderName ?? bankAccountName;
    final effectiveNotes = notes ?? userNotes;

    final body = <String, dynamic>{
      'planId': planId,
      if (method != null && method.isNotEmpty) 'method': method,
      if (methodName != null && methodName.isNotEmpty) 'methodName': methodName,
      if (methodLogo != null && methodLogo.isNotEmpty) 'methodLogo': methodLogo,
      if (effectiveRef.isNotEmpty) 'transactionRef': effectiveRef,
      if (effectiveReceipt.isNotEmpty) 'receiptUrl': effectiveReceipt,
      if (effectiveSender != null && effectiveSender.isNotEmpty) 'senderName': effectiveSender,
      if (effectiveNotes != null && effectiveNotes.isNotEmpty) 'notes': effectiveNotes,
    };

    final res = await http.post(
      url,
      headers: await _client.getHeaders(),
      body: jsonEncode(body),
    );
    final data = jsonDecode(res.body);
    if (res.statusCode == 201 || (res.statusCode == 200 && data['success'] == true)) {
      return data;
    } else {
      throw Exception(data['message'] ?? 'Failed to submit payment receipt');
    }
  }

  Future<List<Map<String, dynamic>>> getMyOfflinePayments() async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/payments/my-offline-requests');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return List<Map<String, dynamic>>.from(data['data'] ?? []);
      }
    } catch (_) {}
    return [];
  }

  Future<String> uploadFile(List<int> bytes, String filename) async {
    final url = Uri.parse('${ApiConstants.baseUrl}/upload');
    final request = http.MultipartRequest('POST', url);
    final headers = await _client.getHeaders();
    request.headers.addAll(headers);
    request.headers.remove('Content-Type');

    request.files.add(
      http.MultipartFile.fromBytes('file', bytes, filename: filename),
    );

    final streamedRes = await request.send();
    final res = await http.Response.fromStream(streamedRes);
    final data = jsonDecode(res.body);

    if (res.statusCode == 200 && data['success'] == true) {
      return data['url'] as String;
    } else {
      throw Exception(data['message'] ?? 'File upload failed');
    }
  }

  Future<List<Map<String, dynamic>>> getLanguages() async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/languages');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return List<Map<String, dynamic>>.from(data['data'] ?? []);
      }
    } catch (_) {}
    return [];
  }

  Future<Map<String, dynamic>?> getMobileConfig() async {
    try {
      final url = Uri.parse('${ApiConstants.baseUrl}/settings/mobile');
      final res = await http.get(url, headers: await _client.getHeaders());
      final data = jsonDecode(res.body);
      if (res.statusCode == 200 && data['success'] == true) {
        return data['data'] as Map<String, dynamic>?;
      }
    } catch (_) {}
    return null;
  }
}
