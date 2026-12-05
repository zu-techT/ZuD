class DeviceSession {
  final String deviceId;
  final String deviceName;
  final String deviceType;
  final String ipAddress;
  final DateTime? lastActive;
  final bool isCurrentDevice;

  DeviceSession({
    required this.deviceId,
    required this.deviceName,
    required this.deviceType,
    required this.ipAddress,
    this.lastActive,
    this.isCurrentDevice = false,
  });

  factory DeviceSession.fromJson(Map<String, dynamic> json) {
    return DeviceSession(
      deviceId: json['deviceId'] ?? '',
      deviceName: json['deviceName'] ?? 'Device',
      deviceType: json['deviceType'] ?? 'other',
      ipAddress: json['ipAddress'] ?? '',
      lastActive: json['lastActive'] != null ? DateTime.tryParse(json['lastActive'].toString()) : null,
      isCurrentDevice: json['isCurrentDevice'] == true,
    );
  }
}

class UserProfile {
  final String id;
  final String name;
  final String avatar;
  final bool isKids;
  final bool hasPin;

  UserProfile({
    required this.id,
    required this.name,
    required this.avatar,
    this.isKids = false,
    this.hasPin = false,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    final pinVal = json['pin'];
    final bool pinSet = json['hasPin'] == true || (pinVal != null && pinVal.toString().trim().isNotEmpty);
    return UserProfile(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: (json['name'] ?? 'Profile').toString(),
      avatar: (json['avatar'] ?? '/uploads/images/avatars/avatar-1.svg').toString(),
      isKids: json['isKids'] == true,
      hasPin: pinSet,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'avatar': avatar,
      'isKids': isKids,
      'hasPin': hasPin,
    };
  }
}

class UserModel {
  final String id;
  final String name;
  final String email;
  final String role;
  final String? avatar;
  final bool isVip;
  final DateTime? vipExpireAt;
  final String preferredLanguage;
  final String? planName;
  final int? planMaxScreens;
  final int? planMaxProfiles;
  final String? planResolution;
  final List<UserProfile> profiles;

  UserModel({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.avatar,
    this.isVip = false,
    this.vipExpireAt,
    this.preferredLanguage = 'en',
    this.planName,
    this.planMaxScreens,
    this.planMaxProfiles,
    this.planResolution,
    this.profiles = const [],
  });

  bool get isAdmin => role == 'admin';

  factory UserModel.fromJson(Map<String, dynamic> json) {
    String? pName;
    int? pScreens;
    int? pProfiles;
    String? pRes;
    if (json['currentPlan'] != null && json['currentPlan'] is Map) {
      final p = json['currentPlan'] as Map<String, dynamic>;
      pName = p['name'];
      pScreens = p['maxScreens'];
      pProfiles = p['maxProfiles'];
      pRes = p['resolution'];
    }

    final rawProfiles = json['profiles'] as List? ?? [];
    final profilesList = rawProfiles
        .whereType<Map<String, dynamic>>()
        .map((p) => UserProfile.fromJson(p))
        .toList();

    return UserModel(
      id: json['id'] ?? json['_id'] ?? '',
      name: json['name'] ?? '',
      email: json['email'] ?? '',
      role: json['role'] ?? 'user',
      avatar: json['avatar'],
      isVip: json['isVip'] == true,
      vipExpireAt: json['vipExpireAt'] != null ? DateTime.tryParse(json['vipExpireAt'].toString()) : null,
      preferredLanguage: json['preferredLanguage'] ?? 'en',
      planName: pName,
      planMaxScreens: pScreens,
      planMaxProfiles: pProfiles,
      planResolution: pRes,
      profiles: profilesList,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'email': email,
      'role': role,
      'avatar': avatar,
      'isVip': isVip,
      'vipExpireAt': vipExpireAt?.toIso8601String(),
      'preferredLanguage': preferredLanguage,
      'planName': planName,
      'planMaxScreens': planMaxScreens,
      'planMaxProfiles': planMaxProfiles,
      'planResolution': planResolution,
      'profiles': profiles.map((p) => p.toJson()).toList(),
    };
  }
}
