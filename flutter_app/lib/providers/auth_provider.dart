import 'package:flutter/foundation.dart';
import '../models/user_model.dart';
import '../services/api_service.dart';

class AuthProvider with ChangeNotifier {
  final ApiService _api = ApiService();
  UserModel? _user;
  UserProfile? _activeProfile;
  bool _isLoading = false;
  String? _errorMessage;

  UserModel? get user => _user;
  UserProfile? get activeProfile => _activeProfile;
  bool get isLoading => _isLoading;
  bool get isAuthenticated => _user != null;
  bool get isAdmin => _user?.isAdmin ?? false;
  String? get errorMessage => _errorMessage;

  void setActiveProfile(UserProfile? profile) {
    ApiService.activeProfileId = profile?.id;
    ApiService.isKidsMode = profile?.isKids == true;
    _activeProfile = profile;
    notifyListeners();
  }

  Future<void> checkAuth() async {
    final token = await _api.getToken();
    if (token != null) {
      try {
        _user = await _api.getMe();
      } catch (e) {
        await _api.removeToken();
        _user = null;
      }
      notifyListeners();
    }
  }

  Future<bool> login(
    String email,
    String password, {
    String? kickDeviceId,
    bool force = false,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.login(
        email,
        password,
        kickDeviceId: kickDeviceId,
        force: force,
      );
      _user = UserModel.fromJson(res['data']);
      _isLoading = false;
      notifyListeners();
      return true;
    } on DeviceLimitException {
      _isLoading = false;
      rethrow;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<bool> loginWithToken(String token) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await _api.saveToken(token);
      _user = await _api.getMe();
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      await _api.removeToken();
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<bool> register(String name, String email, String password) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.register(name, email, password);
      _user = UserModel.fromJson(res['data']);
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<bool> socialLogin({
    required String provider,
    required String socialId,
    required String name,
    required String email,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.socialLogin(
        provider: provider,
        socialId: socialId,
        name: name,
        email: email,
      );
      _user = UserModel.fromJson(res['data']);
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<bool> phoneLogin(String phoneNumber, String otpCode) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.phoneLogin(phoneNumber, otpCode);
      _user = UserModel.fromJson(res['data']);
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<void> refreshUser() async {
    try {
      _user = await _api.getMe();
      notifyListeners();
    } catch (_) {}
  }

  Future<bool> updateProfile({
    String? name,
    String? avatar,
    String? preferredLanguage,
    String? oldPassword,
    String? newPassword,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _user = await _api.updateProfile(
        name: name,
        avatar: avatar,
        preferredLanguage: preferredLanguage,
        oldPassword: oldPassword,
        newPassword: newPassword,
      );
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<bool> deleteAccount({String? password}) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await _api.deleteAccount(password: password);
      _user = null;
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<List<UserProfile>> fetchProfiles() async {
    try {
      final list = await _api.getProfiles();
      if (_user != null) {
        _user = UserModel(
          id: _user!.id,
          name: _user!.name,
          email: _user!.email,
          role: _user!.role,
          avatar: _user!.avatar,
          isVip: _user!.isVip,
          vipExpireAt: _user!.vipExpireAt,
          preferredLanguage: _user!.preferredLanguage,
          planName: _user!.planName,
          planMaxScreens: _user!.planMaxScreens,
          planMaxProfiles: _user!.planMaxProfiles,
          planResolution: _user!.planResolution,
          profiles: list,
        );
        notifyListeners();
      }
      return list;
    } catch (_) {
      return _user?.profiles ?? [];
    }
  }

  Future<UserProfile?> addProfile({
    required String name,
    required String avatar,
    bool isKids = false,
    String? pin,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final p = await _api.createProfile(name: name, avatar: avatar, isKids: isKids, pin: pin);
      await fetchProfiles();
      _isLoading = false;
      notifyListeners();
      return p;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return null;
    }
  }

  Future<UserProfile?> editProfile({
    required String profileId,
    String? name,
    String? avatar,
    bool? isKids,
    String? pin,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final p = await _api.updateProfileItem(
        profileId: profileId,
        name: name,
        avatar: avatar,
        isKids: isKids,
        pin: pin,
      );
      await fetchProfiles();
      if (_activeProfile?.id == profileId) {
        _activeProfile = p;
      }
      _isLoading = false;
      notifyListeners();
      return p;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return null;
    }
  }

  Future<bool> deleteProfile(String profileId) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      await _api.deleteProfileItem(profileId);
      await fetchProfiles();
      if (_activeProfile?.id == profileId) {
        _activeProfile = null;
      }
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _isLoading = false;
      _errorMessage = e.toString().replaceAll('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<bool> verifyPin(String profileId, String pin) async {
    return await _api.verifyProfilePin(profileId, pin);
  }

  Future<void> logout() async {
    await _api.removeToken();
    _user = null;
    _activeProfile = null;
    ApiService.activeProfileId = null;
    ApiService.isKidsMode = false;
    notifyListeners();
  }
}
