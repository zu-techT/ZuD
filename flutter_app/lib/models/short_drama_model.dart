import '../core/config/app_config.dart';
import 'short_drama_episode_model.dart';

class ShortDramaModel {
  final String id;
  final String title;
  final String description;
  final String posterUrl;
  final String backdropUrl;
  final bool isPremium;
  final int freeEpisodesCount;
  final List<ShortDramaEpisode> episodes;

  ShortDramaModel({
    required this.id,
    required this.title,
    required this.description,
    required this.posterUrl,
    required this.backdropUrl,
    required this.isPremium,
    required this.freeEpisodesCount,
    required this.episodes,
  });

  factory ShortDramaModel.fromJson(Map<String, dynamic> json) {
    final rawEpisodes = json['episodes'] as List? ?? [];
    return ShortDramaModel(
      id: json['_id'] ?? json['id'] ?? '',
      title: json['title'] ?? '',
      description: json['description'] ?? '',
      posterUrl: AppConfig.resolveImageUrl(json['posterUrl']),
      backdropUrl: AppConfig.resolveImageUrl(json['backdropUrl']),
      isPremium: json['isPremium'] ?? false,
      freeEpisodesCount: json['freeEpisodesCount'] ?? 3,
      episodes: rawEpisodes
          .map((e) => ShortDramaEpisode.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}
