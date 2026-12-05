import '../core/config/app_config.dart';
import 'cast_member.dart';
import 'movie_model.dart' show VideoServer;

class EpisodeModel {
  final String id;
  final int episodeNumber;
  final int seasonNumber;
  final String? seasonId;
  final String title;
  final String videoUrl;
  final String? thumbnailUrl;
  final int duration;
  final List<VideoServer> servers;
  final String? downloadUrl;
  final String downloadType;

  bool get isDownloadable => downloadType != 'disabled' && (downloadUrl != null && downloadUrl!.trim().isNotEmpty);
  bool get isExternalDownload => downloadType == 'external';

  EpisodeModel({
    required this.id,
    required this.episodeNumber,
    this.seasonNumber = 1,
    this.seasonId,
    required this.title,
    required this.videoUrl,
    this.thumbnailUrl,
    required this.duration,
    this.servers = const [],
    this.downloadUrl,
    this.downloadType = 'local',
  });

  factory EpisodeModel.fromJson(Map<String, dynamic> json) {
    int sNum = 1;
    String? sId;
    if (json['seasonNumber'] != null) {
      sNum = (json['seasonNumber'] is num) ? (json['seasonNumber'] as num).toInt() : 1;
    } else if (json['season'] != null) {
      if (json['season'] is Map) {
        sNum = json['season']['seasonNumber'] ?? 1;
        sId = json['season']['_id'] ?? json['season']['id'];
      } else if (json['season'] is String) {
        sId = json['season'];
      }
    }

    final rawServers = json['servers'] as List? ?? [];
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
        quality: '4K UHD',
        type: json['videoType'] ?? 'link',
      ));
    }

    final resolvedVideoUrl = directVideo.isNotEmpty
        ? directVideo
        : (serversList.isNotEmpty ? serversList.first.url : '');

    return EpisodeModel(
      id: json['_id'] ?? json['id'] ?? '',
      episodeNumber: json['episodeNumber'] ?? 1,
      seasonNumber: sNum,
      seasonId: sId,
      title: json['title'] ?? 'Episode',
      videoUrl: resolvedVideoUrl,
      thumbnailUrl: AppConfig.resolveImageUrl(json['thumbnailUrl']),
      duration: json['duration'] ?? 45,
      servers: serversList,
      downloadUrl: (json['downloadUrl'] != null && json['downloadUrl'].toString().trim().isNotEmpty)
          ? json['downloadUrl'].toString().trim()
          : null,
      downloadType: json['downloadType']?.toString().trim().toLowerCase() ??
          ((json['downloadUrl'] != null && json['downloadUrl'].toString().trim().isNotEmpty) ? 'local' : 'disabled'),
    );
  }
}

class SeasonModel {
  final String id;
  final int seasonNumber;
  final String title;
  final List<EpisodeModel> episodes;

  SeasonModel({
    required this.id,
    required this.seasonNumber,
    required this.title,
    required this.episodes,
  });

  factory SeasonModel.fromJson(Map<String, dynamic> json) {
    var rawEpisodes = json['episodes'] as List? ?? [];
    return SeasonModel(
      id: json['_id'] ?? json['id'] ?? '',
      seasonNumber: json['seasonNumber'] ?? 1,
      title: json['title'] ?? 'Season ${json['seasonNumber'] ?? 1}',
      episodes: rawEpisodes.map((e) => EpisodeModel.fromJson(e)).toList(),
    );
  }
}

class SeriesModel {
  final String id;
  final String title;
  final String description;
  final String posterUrl;
  final String backdropUrl;
  final String? trailerUrl;
  final double rating;
  final int releaseYear;
  final int totalSeasons;
  final String status;
  final bool isFeatured;
  final List<SeasonModel> seasons;
  final List<EpisodeModel> episodes;
  final List<CastMember> cast;
  final List<String> genres;

  SeriesModel({
    required this.id,
    required this.title,
    required this.description,
    required this.posterUrl,
    required this.backdropUrl,
    this.trailerUrl,
    required this.rating,
    required this.releaseYear,
    required this.totalSeasons,
    required this.status,
    this.isFeatured = false,
    this.seasons = const [],
    this.episodes = const [],
    this.cast = const [],
    this.genres = const [],
  });

  factory SeriesModel.fromJson(Map<String, dynamic> json) {
    var rawSeasons = json['seasons'] as List? ?? [];
    var rawEpisodes = json['episodes'] as List? ?? [];
    var rawCast = json['cast'] as List? ?? [];
    var rawGenres = json['genres'] as List? ?? [];

    final genresList = rawGenres.map((g) {
      if (g is Map) return g['name']?.toString() ?? g['slug']?.toString() ?? '';
      return g.toString();
    }).where((s) => s.isNotEmpty).toList();

    return SeriesModel(
      id: json['_id'] ?? json['id'] ?? '',
      title: json['title'] ?? '',
      description: json['description'] ?? '',
      posterUrl: AppConfig.resolveImageUrl(json['posterUrl']),
      backdropUrl: AppConfig.resolveImageUrl(json['backdropUrl']),
      trailerUrl: json['trailerUrl'],
      rating: (json['rating'] is num) ? (json['rating'] as num).toDouble() : 8.5,
      releaseYear: json['releaseYear'] ?? 2024,
      totalSeasons: json['totalSeasons'] ?? 1,
      status: json['status'] ?? 'Ongoing',
      isFeatured: json['isFeatured'] ?? false,
      seasons: rawSeasons.map((s) => SeasonModel.fromJson(s)).toList(),
      episodes: rawEpisodes.map((e) => EpisodeModel.fromJson(e)).toList(),
      cast: rawCast.map((c) {
        try {
          return CastMember.fromJson(c);
        } catch (_) {
          return null;
        }
      }).whereType<CastMember>().toList(),
      genres: genresList,
    );
  }
}
