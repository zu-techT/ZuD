import '../core/config/app_config.dart';
import 'cast_member.dart';

class VideoServer {
  final String name;
  final String url;
  final String quality;
  final String type; // 'link', 'upload', 'embed'

  VideoServer({
    required this.name,
    required this.url,
    this.quality = '4K UHD',
    this.type = 'link',
  });

  factory VideoServer.fromJson(Map<String, dynamic> json) {
    return VideoServer(
      name: json['name'] ?? 'Server 1',
      url: json['url'] ?? '',
      quality: json['quality'] ?? '4K UHD',
      type: json['type'] ?? 'link',
    );
  }

  Map<String, dynamic> toJson() => {
        'name': name,
        'url': url,
        'quality': quality,
        'type': type,
      };
}

class MovieModel {
  final String id;
  final String title;
  final String description;
  final String posterUrl;
  final String backdropUrl;
  final String videoUrl;
  final String? trailerUrl;
  final double rating;
  final int releaseYear;
  final int duration;
  final String quality;
  final String ageRating;
  final bool isFeatured;
  final bool isTrending;
  final List<CastMember> cast;
  final List<VideoServer> servers;
  final String? downloadUrl;
  final String downloadType;
  final List<String> genres;

  bool get isDownloadable => downloadType != 'disabled' && (downloadUrl != null && downloadUrl!.trim().isNotEmpty);
  bool get isExternalDownload => downloadType == 'external';

  MovieModel({
    required this.id,
    required this.title,
    required this.description,
    required this.posterUrl,
    required this.backdropUrl,
    required this.videoUrl,
    this.trailerUrl,
    required this.rating,
    required this.releaseYear,
    required this.duration,
    required this.quality,
    required this.ageRating,
    this.isFeatured = false,
    this.isTrending = false,
    this.cast = const [],
    this.servers = const [],
    this.downloadUrl,
    this.downloadType = 'local',
    this.genres = const [],
  });

  factory MovieModel.fromJson(Map<String, dynamic> json) {
    final rawCast = json['cast'] as List? ?? [];
    final rawServers = json['servers'] as List? ?? [];
    final rawGenres = json['genres'] as List? ?? [];

    final genresList = rawGenres.map((g) {
      if (g is Map) return g['name']?.toString() ?? g['slug']?.toString() ?? '';
      return g.toString();
    }).where((s) => s.isNotEmpty).toList();

    List<VideoServer> serversList = rawServers.map((s) {
      try {
        if (s is Map<String, dynamic>) {
          return VideoServer.fromJson(s);
        } else if (s is Map) {
          return VideoServer.fromJson(Map<String, dynamic>.from(s));
        }
        return null;
      } catch (_) {
        return null;
      }
    }).whereType<VideoServer>().toList();

    final directVideo = json['videoUrl'] ?? '';
    if (serversList.isEmpty && directVideo.isNotEmpty) {
      serversList.add(VideoServer(
        name: 'Server 1 (Primary)',
        url: directVideo,
        quality: json['quality'] ?? '4K UHD',
        type: json['videoType'] ?? 'link',
      ));
    }

    final resolvedVideoUrl = directVideo.isNotEmpty
        ? directVideo
        : (serversList.isNotEmpty ? serversList.first.url : '');

    return MovieModel(
      id: json['_id'] ?? json['id'] ?? '',
      title: json['title'] ?? '',
      description: json['description'] ?? '',
      posterUrl: AppConfig.resolveImageUrl(json['posterUrl']),
      backdropUrl: AppConfig.resolveImageUrl(json['backdropUrl']),
      videoUrl: resolvedVideoUrl,
      trailerUrl: json['trailerUrl'],
      rating: (json['rating'] is num) ? (json['rating'] as num).toDouble() : 7.5,
      releaseYear: json['releaseYear'] ?? 2024,
      duration: json['duration'] ?? 120,
      quality: json['quality'] ?? '4K UHD',
      ageRating: json['ageRating'] ?? 'PG-13',
      isFeatured: json['isFeatured'] ?? false,
      isTrending: json['isTrending'] ?? false,
      cast: rawCast.map((c) {
        try {
          return CastMember.fromJson(c);
        } catch (_) {
          return null;
        }
      }).whereType<CastMember>().toList(),
      servers: serversList,
      downloadUrl: (json['downloadUrl'] != null && json['downloadUrl'].toString().trim().isNotEmpty)
          ? json['downloadUrl'].toString().trim()
          : null,
      downloadType: json['downloadType']?.toString().trim().toLowerCase() ??
          ((json['downloadUrl'] != null && json['downloadUrl'].toString().trim().isNotEmpty) ? 'local' : 'disabled'),
      genres: genresList,
    );
  }
}
