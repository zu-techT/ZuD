import '../core/config/app_config.dart';

class CastMember {
  final String name;
  final String character;
  final String profileUrl;

  CastMember({
    required this.name,
    this.character = '',
    required this.profileUrl,
  });

  factory CastMember.fromJson(dynamic json) {
    if (json is String) {
      return CastMember(
        name: json.trim().isEmpty ? 'Actor' : json.trim(),
        character: '',
        profileUrl: AppConfig.resolveImageUrl(''),
      );
    }
    if (json is Map) {
      final rawProfile = json['profileUrl'] ?? json['profile_path'] ?? '';
      return CastMember(
        name: (json['name']?.toString() ?? 'Actor').trim(),
        character: (json['character']?.toString() ?? '').trim(),
        profileUrl: AppConfig.resolveImageUrl(rawProfile?.toString()),
      );
    }
    return CastMember(
      name: json?.toString() ?? 'Actor',
      character: '',
      profileUrl: AppConfig.resolveImageUrl(''),
    );
  }
}
