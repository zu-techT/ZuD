import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_theme.dart';
import '../../models/series_model.dart';
import '../../services/api_service.dart';
import '../../services/ad_service.dart';
import '../../services/download_service.dart';
import '../../widgets/banner_ad_widget.dart';
import '../player/video_player_screen.dart';
import '../actor/actor_profile_screen.dart';

class SeriesDetailScreen extends StatefulWidget {
  final SeriesModel series;

  const SeriesDetailScreen({super.key, required this.series});

  @override
  State<SeriesDetailScreen> createState() => _SeriesDetailScreenState();
}

class _SeriesDetailScreenState extends State<SeriesDetailScreen> {
  late SeriesModel _series;
  bool _loading = true;
  int _selectedSeasonNumber = 1;

  @override
  void initState() {
    super.initState();
    _series = widget.series;
    _fetchFullSeries();
  }

  Future<void> _fetchFullSeries() async {
    final full = await ApiService().getSeriesById(widget.series.id);
    if (full != null && mounted) {
      setState(() {
        _series = full;
        _loading = false;
        if (_series.seasons.isNotEmpty) {
          _selectedSeasonNumber = _series.seasons.first.seasonNumber;
        }
      });
    } else if (mounted) {
      setState(() {
        _loading = false;
      });
    }
  }

  Future<void> _playTrailer() async {
    final trailer = _series.trailerUrl;
    if (trailer == null || trailer.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('No trailer available for this series')),
      );
      return;
    }

    final trimmed = trailer.trim();
    final isYouTube = trimmed.contains('youtube.com') || trimmed.contains('youtu.be');

    if (isYouTube) {
      final uri = Uri.parse(trimmed);
      try {
        await launchUrl(uri, mode: LaunchMode.externalApplication);
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Could not open YouTube trailer: $e')),
          );
        }
      }
    } else {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => VideoPlayerScreen(
            videoUrl: trimmed,
            title: '${_series.title} - Official Trailer',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentSeason = _series.seasons.firstWhere(
      (s) => s.seasonNumber == _selectedSeasonNumber,
      orElse: () => SeasonModel(
        id: '',
        seasonNumber: _selectedSeasonNumber,
        title: 'Season $_selectedSeasonNumber',
        episodes: _series.episodes,
      ),
    );

    final filteredEpisodes = _series.episodes.where((e) => e.seasonNumber == _selectedSeasonNumber).toList();
    final episodesToDisplay = currentSeason.episodes.isNotEmpty
        ? currentSeason.episodes
        : (filteredEpisodes.isNotEmpty ? filteredEpisodes : _series.episodes);

    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 280,
            pinned: true,
            backgroundColor: AppTheme.darkBackground,
            flexibleSpace: FlexibleSpaceBar(
              background: Stack(
                fit: StackFit.expand,
                children: [
                  CachedNetworkImage(
                    imageUrl: _series.backdropUrl.isNotEmpty
                        ? _series.backdropUrl
                        : _series.posterUrl,
                    fit: BoxFit.cover,
                  ),
                  Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.transparent,
                          AppTheme.darkBackground.withOpacity(0.5),
                          AppTheme.darkBackground,
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _series.title,
                    style: const TextStyle(
                      fontSize: 26,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryRed,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text(
                          'TV SERIES',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      const Icon(Icons.star, color: AppTheme.accentGold, size: 16),
                      const SizedBox(width: 4),
                      Text(
                        _series.rating.toString(),
                        style: const TextStyle(
                          color: AppTheme.accentGold,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(width: 14),
                      Text(
                        _series.releaseYear.toString(),
                        style: const TextStyle(color: AppTheme.textMuted),
                      ),
                      const SizedBox(width: 14),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.emerald.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          _series.status,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: AppTheme.emeraldAccent,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (_series.trailerUrl != null && _series.trailerUrl!.trim().isNotEmpty) ...[
                    const SizedBox(height: 16),
                    SizedBox(
                      height: 42,
                      child: OutlinedButton.icon(
                        onPressed: _playTrailer,
                        icon: const Icon(Icons.ondemand_video_rounded, color: Colors.white, size: 20),
                        label: const Text(
                          'Watch Official Trailer',
                          style: TextStyle(fontWeight: FontWeight.bold, color: Colors.white),
                        ),
                        style: OutlinedButton.styleFrom(
                          side: const BorderSide(color: Colors.white24, width: 1.5),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10),
                          ),
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                        ),
                      ),
                    ),
                  ],

                  const SizedBox(height: 16),
                  Text(
                    _series.description,
                    style: const TextStyle(
                      fontSize: 14,
                      color: AppTheme.textMuted,
                      height: 1.5,
                    ),
                  ),
                  if (_series.cast.isNotEmpty) ...[
                    const SizedBox(height: 24),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Top Cast & Crew',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                        Text(
                          '${_series.cast.length} Actors',
                          style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      height: 125,
                      child: ListView.builder(
                        scrollDirection: Axis.horizontal,
                        itemCount: _series.cast.length,
                        itemBuilder: (context, index) {
                          final actor = _series.cast[index];
                          return GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => ActorProfileScreen(
                                    actorName: actor.name,
                                    profileUrl: actor.profileUrl,
                                  ),
                                ),
                              );
                            },
                            child: Container(
                              width: 85,
                              margin: const EdgeInsets.only(right: 14),
                              child: Column(
                                children: [
                                  Container(
                                    width: 64,
                                    height: 64,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      border: Border.all(color: AppTheme.borderColor, width: 2),
                                    ),
                                    child: ClipOval(
                                      child: CachedNetworkImage(
                                        imageUrl: actor.profileUrl,
                                        fit: BoxFit.cover,
                                        placeholder: (context, url) => Container(
                                          color: AppTheme.cardDark,
                                          child: const Icon(Icons.person, color: Colors.white30, size: 30),
                                        ),
                                        errorWidget: (context, url, error) => Container(
                                          color: AppTheme.cardDark,
                                          child: const Icon(Icons.person, color: Colors.white30, size: 30),
                                        ),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    actor.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.bold,
                                      color: Colors.white,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    actor.character.isNotEmpty ? actor.character : 'Actor',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      fontSize: 10,
                                      color: AppTheme.textMuted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  ],

                  const SizedBox(height: 20),
                  const Center(child: BannerAdWidget()),

                  const SizedBox(height: 20),
                  if (_series.seasons.isNotEmpty) ...[
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Episodes & Seasons',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                        DropdownButton<int>(
                          value: _selectedSeasonNumber,
                          dropdownColor: AppTheme.cardDark,
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                          underline: Container(),
                          icon: const Icon(Icons.keyboard_arrow_down, color: AppTheme.primaryRed),
                          items: _series.seasons.map((s) {
                            return DropdownMenuItem<int>(
                              value: s.seasonNumber,
                              child: Text('Season ${s.seasonNumber}'),
                            );
                          }).toList(),
                          onChanged: (val) {
                            if (val != null) {
                              setState(() {
                                _selectedSeasonNumber = val;
                              });
                            }
                          },
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (_loading)
                    const Center(child: CircularProgressIndicator(color: AppTheme.primaryRed))
                  else if (episodesToDisplay.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(24),
                      alignment: Alignment.center,
                      child: const Text(
                        'Episodes are being added. Check back soon!',
                        style: TextStyle(color: AppTheme.textMuted),
                      ),
                    )
                  else
                    ListView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: episodesToDisplay.length,
                      itemBuilder: (context, index) {
                        final ep = episodesToDisplay[index];
                        return Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          decoration: BoxDecoration(
                            color: AppTheme.cardDark,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: Colors.white10),
                          ),
                          child: ListTile(
                            onTap: () {
                              AdService.instance.showInterstitialAd(
                                onDismissed: () {
                                  if (!mounted) return;
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (_) => VideoPlayerScreen(
                                        videoUrl: ep.videoUrl,
                                        title: '${_series.title} - E${ep.episodeNumber}: ${ep.title}',
                                        posterUrl: ep.thumbnailUrl ?? _series.backdropUrl,
                                        mediaId: ep.id,
                                        servers: ep.servers,
                                        series: _series,
                                        episodes: _series.episodes,
                                        initialEpisode: ep,
                                      ),
                                    ),
                                  );
                                },
                              );
                            },
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            leading: ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: ep.thumbnailUrl != null && ep.thumbnailUrl!.isNotEmpty
                                  ? CachedNetworkImage(
                                      imageUrl: ep.thumbnailUrl!,
                                      width: 70,
                                      height: 50,
                                      fit: BoxFit.cover,
                                    )
                                  : Container(
                                      width: 70,
                                      height: 50,
                                      color: Colors.white10,
                                      child: const Icon(Icons.tv, color: Colors.white30),
                                    ),
                            ),
                            title: Text(
                              'E${ep.episodeNumber}: ${ep.title}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 14,
                              ),
                            ),
                            subtitle: Text(
                              '${ep.duration} mins',
                              style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                            ),
                            trailing: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                if (ep.isDownloadable) ...[
                                  IconButton(
                                    icon: Icon(
                                      ep.isExternalDownload
                                          ? Icons.open_in_browser_rounded
                                          : Icons.download_rounded,
                                      color: ep.isExternalDownload ? Colors.amber : Colors.white70,
                                      size: 24,
                                    ),
                                    onPressed: () {
                                      final episodeTitle = '${_series.title} - S${ep.seasonNumber}E${ep.episodeNumber} ${ep.title}';
                                      DownloadService().handleDownload(
                                        context,
                                        rawUrl: ep.downloadUrl!,
                                        title: episodeTitle,
                                        downloadType: ep.downloadType,
                                      );
                                    },
                                    tooltip: ep.isExternalDownload ? 'Open External Download' : 'Download Episode Offline',
                                  ),
                                  const SizedBox(width: 4),
                                ],
                                IconButton(
                                  icon: const Icon(Icons.play_circle_fill, color: AppTheme.primaryRed, size: 36),
                                  onPressed: () {
                                    AdService.instance.showInterstitialAd(
                                      onDismissed: () {
                                        if (!mounted) return;
                                        Navigator.push(
                                          context,
                                          MaterialPageRoute(
                                            builder: (_) => VideoPlayerScreen(
                                              videoUrl: ep.videoUrl,
                                              title: '${_series.title} - E${ep.episodeNumber}: ${ep.title}',
                                              posterUrl: ep.thumbnailUrl ?? _series.backdropUrl,
                                              mediaId: ep.id,
                                              servers: ep.servers,
                                              series: _series,
                                              episodes: _series.episodes,
                                              initialEpisode: ep,
                                            ),
                                          ),
                                        );
                                      },
                                    );
                                  },
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),

                  const SizedBox(height: 32),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
