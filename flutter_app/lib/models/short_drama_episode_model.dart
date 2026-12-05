class ShortDramaEpisode {
  final String id;
  final String title;
  final int episodeNumber;
  final String videoUrl;
  final int duration;
  final bool isFree;
  final bool isUnlocked;
  final bool isLockedSequentially;

  ShortDramaEpisode({
    required this.id,
    required this.title,
    required this.episodeNumber,
    required this.videoUrl,
    required this.duration,
    required this.isFree,
    this.isUnlocked = true,
    this.isLockedSequentially = false,
  });

  factory ShortDramaEpisode.fromJson(Map<String, dynamic> json) {
    return ShortDramaEpisode(
      id: json['_id'] ?? json['id'] ?? '',
      title: json['title'] ?? '',
      episodeNumber: json['episodeNumber'] ?? 1,
      videoUrl: json['videoUrl'] ?? '',
      duration: json['duration'] ?? 0,
      isFree: json['isFree'] ?? true,
      isUnlocked: json['isUnlocked'] ?? true,
      isLockedSequentially: json['isLockedSequentially'] ?? false,
    );
  }
}
