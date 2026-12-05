import '../../services/api_service.dart';
import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_theme.dart';
import '../../models/movie_model.dart';
import '../../services/ad_service.dart';
import '../../services/download_service.dart';
import '../../widgets/banner_ad_widget.dart';
import '../player/video_player_screen.dart';
import '../actor/actor_profile_screen.dart';

class MovieDetailScreen extends StatefulWidget {
  final MovieModel movie;

  const MovieDetailScreen({super.key, required this.movie});

  @override
  State<MovieDetailScreen> createState() => _MovieDetailScreenState();
}

class _MovieDetailScreenState extends State<MovieDetailScreen> {
  bool _isInWatchlist = false;
  String? _watchlistId;
  final _api = ApiService();

  @override
  void initState() {
    super.initState();
    _checkWatchlist();
  }

  Future<void> _checkWatchlist() async {
    final res = await _api.checkInWatchlistMap(widget.movie.id, 'movie');
    if (mounted) {
      setState(() {
        _isInWatchlist = res['isInWatchlist'];
        _watchlistId = res['watchlistId'];
      });
    }
  }

  Future<void> _toggleWatchlist() async {
    if (_isInWatchlist && _watchlistId != null) {
      final success = await _api.removeFromWatchlist(_watchlistId!);
      if (success && mounted) {
        setState(() {
          _isInWatchlist = false;
          _watchlistId = null;
        });
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Removed from Watchlist')));
      }
    } else {
      final res = await _api.addToWatchlistMap(widget.movie.id, 'movie');
      if (res['success'] == true && mounted) {
        setState(() {
          _isInWatchlist = true;
          _watchlistId = res['watchlistId'];
        });
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Added to Watchlist')));
      }
    }
  }

  Future<void> _playTrailer(BuildContext context) async {
    final trailer = widget.movie.trailerUrl;

    
    if (trailer == null || trailer.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('No trailer available for this movie')),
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
        if (context.mounted) {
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
            title: '${widget.movie.title} - Official Trailer',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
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
                    imageUrl: widget.movie.backdropUrl,
                    fit: BoxFit.cover,
                    placeholder: (context, url) => Container(
                      color: AppTheme.cardDark,
                      child: const Center(
                        child: CircularProgressIndicator(color: AppTheme.primaryRed),
                      ),
                    ),
                    errorWidget: (context, url, error) => Container(
                      color: AppTheme.cardDark,
                      child: const Icon(Icons.movie, color: Colors.white24, size: 50),
                    ),
                  ),
                  Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.transparent,
                          AppTheme.darkBackground.withOpacity(0.4),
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
                    widget.movie.title,
                    style: const TextStyle(
                      fontSize: 26,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      const Icon(Icons.star, color: AppTheme.accentGold, size: 16),
                      const SizedBox(width: 4),
                      Text(
                        widget.movie.rating.toString(),
                        style: const TextStyle(
                          color: AppTheme.accentGold,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(width: 14),
                      Text(
                        widget.movie.releaseYear.toString(),
                        style: const TextStyle(color: AppTheme.textMuted),
                      ),
                      const SizedBox(width: 14),
                      Text(
                        '${widget.movie.duration} mins',
                        style: const TextStyle(color: AppTheme.textMuted),
                      ),
                      const SizedBox(width: 14),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: Colors.white12,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          widget.movie.quality,
                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 20),
                  Row(
                    children: [
                      Expanded(
                        child: SizedBox(
                          height: 48,
                          child: ElevatedButton.icon(
                            onPressed: () {
                              AdService.instance.showInterstitialAd(
                                onDismissed: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (_) => VideoPlayerScreen(
                                        videoUrl: widget.movie.videoUrl,
                                        title: widget.movie.title,
                                        posterUrl: widget.movie.backdropUrl.isNotEmpty ? widget.movie.backdropUrl : widget.movie.posterUrl,
                                        mediaId: widget.movie.id,
                                        servers: widget.movie.servers,
                                      ),
                                    ),
                                  );
                                },
                              );
                            },
                            icon: const Icon(Icons.play_arrow_rounded, color: Colors.white),
                            label: const Text(
                              'Play Movie',
                              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppTheme.primaryRed,
                              foregroundColor: Colors.white,
                              elevation: 4,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                          ),
                        ),
                      ),
                      if (widget.movie.trailerUrl != null && widget.movie.trailerUrl!.trim().isNotEmpty) ...[
                        const SizedBox(width: 10),
                        SizedBox(
                          height: 48,
                          child: OutlinedButton.icon(
                            onPressed: () => _playTrailer(context),
                            icon: const Icon(Icons.ondemand_video_rounded, color: Colors.white, size: 18),
                            label: const Text(
                              'Trailer',
                              style: TextStyle(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 13),
                            ),
                            style: OutlinedButton.styleFrom(
                              side: const BorderSide(color: Colors.white24, width: 1.5),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                              padding: const EdgeInsets.symmetric(horizontal: 12),
                            ),
                          ),
                        ),
                      ],
                      
                      const SizedBox(width: 10),
                      SizedBox(
                        height: 48,
                        child: OutlinedButton(
                          onPressed: _toggleWatchlist,
                          style: OutlinedButton.styleFrom(
                            side: BorderSide(
                              color: _isInWatchlist ? AppTheme.emeraldAccent : Colors.white24,
                              width: 1.5,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                            padding: const EdgeInsets.symmetric(horizontal: 14),
                          ),
                          child: Icon(
                            _isInWatchlist ? Icons.bookmark_added_rounded : Icons.bookmark_add_outlined,
                            color: _isInWatchlist ? AppTheme.emeraldAccent : Colors.white,
                            size: 22,
                          ),
                        ),
                      ),
                      if (widget.movie.isDownloadable) ...[
                        const SizedBox(width: 10),
                        SizedBox(
                          height: 48,
                          child: OutlinedButton(
                            onPressed: () {
                              DownloadService().handleDownload(
                                context,
                                rawUrl: widget.movie.downloadUrl!,
                                title: widget.movie.title,
                                downloadType: widget.movie.downloadType,
                              );
                            },
                            style: OutlinedButton.styleFrom(
                              side: BorderSide(
                                color: widget.movie.isExternalDownload ? Colors.amber.withOpacity(0.5) : Colors.white24,
                                width: 1.5,
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                              padding: const EdgeInsets.symmetric(horizontal: 14),
                            ),
                            child: Icon(
                              widget.movie.isExternalDownload
                                  ? Icons.open_in_browser_rounded
                                  : Icons.download_rounded,
                              color: widget.movie.isExternalDownload ? Colors.amber : AppTheme.primaryRed,
                              size: 22,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                  Container(
                    margin: const EdgeInsets.only(top: 12),
                    width: double.infinity,
                    height: 44,
                    child: OutlinedButton.icon(
                      onPressed: () {
                        AdService.instance.showRewardedAd(
                          onRewarded: (reward) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                backgroundColor: Colors.green,
                                content: Text('🎉 Reward Unlocked! Enjoy 4K Ultra HD Streaming.'),
                              ),
                            );
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => VideoPlayerScreen(
                                  videoUrl: widget.movie.videoUrl,
                                  title: widget.movie.title,
                                  posterUrl: widget.movie.backdropUrl.isNotEmpty ? widget.movie.backdropUrl : widget.movie.posterUrl,
                                  mediaId: widget.movie.id,
                                  servers: widget.movie.servers,
                                ),
                              ),
                            );
                          },
                        );
                      },
                      icon: const Icon(Icons.card_giftcard_rounded, color: Colors.amber, size: 18),
                      label: const Text(
                        'Watch Ad to Unlock 4K Ultra HD Stream',
                        style: TextStyle(color: Colors.amber, fontWeight: FontWeight.bold, fontSize: 13),
                      ),
                      style: OutlinedButton.styleFrom(
                        side: const BorderSide(color: Colors.amber, width: 1.2),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                  ),

                  const SizedBox(height: 24),

                  const Text(
                    'Storyline',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    widget.movie.description,
                    style: const TextStyle(
                      color: Color(0xFFCAD0E0),
                      fontSize: 14,
                      height: 1.5,
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Center(child: BannerAdWidget()),
                  if (widget.movie.cast.isNotEmpty) ...[
                    const SizedBox(height: 28),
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
                          '${widget.movie.cast.length} Actors',
                          style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    SizedBox(
                      height: 125,
                      child: ListView.builder(
                        scrollDirection: Axis.horizontal,
                        itemCount: widget.movie.cast.length,
                        itemBuilder: (context, index) {
                          final actor = widget.movie.cast[index];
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
