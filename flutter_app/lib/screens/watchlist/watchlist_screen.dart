import '../../core/config/app_config.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/language_provider.dart';
import '../../services/api_service.dart';
import '../../models/movie_model.dart';
import '../../models/series_model.dart';
import '../../models/short_drama_model.dart';
import '../player/video_player_screen.dart';
import '../player/short_drama_player_screen.dart';

class WatchlistScreen extends StatefulWidget {
  const WatchlistScreen({super.key});

  @override
  State<WatchlistScreen> createState() => _WatchlistScreenState();
}

class _WatchlistScreenState extends State<WatchlistScreen> {
  final ApiService _api = ApiService();
  List<Map<String, dynamic>> _watchlist = [];
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadWatchlist();
  }

  Future<void> _loadWatchlist() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final items = await _api.getWatchlist();
      if (mounted) {
        setState(() {
          _watchlist = items;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = 'Failed to load watchlist';
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _removeItem(String id, int index) async {
    final removedItem = _watchlist[index];
    setState(() {
      _watchlist.removeAt(index);
    });

    final success = await _api.removeFromWatchlist(id);
    if (!success && mounted) {

      setState(() {
        _watchlist.insert(index, removedItem);
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not remove item. Please try again.')),
      );
    } else if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Removed from Watchlist'),
          duration: Duration(seconds: 2),
        ),
      );
    }
  }

  void _playItem(Map<String, dynamic> item) {
    final itemType = item['itemType']?.toString().toLowerCase() ?? '';
    final movieData = item['movie'];
    final seriesData = item['series'];
    final shortDramaData = item['shortDrama'];

    if (itemType == 'movie' && movieData != null) {
      final movie = MovieModel.fromJson(movieData);
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => VideoPlayerScreen(
            videoUrl: movie.videoUrl,
            title: movie.title,
            mediaId: movie.id,
            posterUrl: movie.posterUrl,
          ),
        ),
      );
    } else if (itemType == 'short_drama' && shortDramaData != null) {
      final drama = ShortDramaModel.fromJson(shortDramaData);
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => ShortDramaPlayerScreen(drama: drama),
        ),
      );
    } else if (itemType == 'series' && seriesData != null) {
      final series = SeriesModel.fromJson(seriesData);
      final firstEp = series.seasons.isNotEmpty && series.seasons[0].episodes.isNotEmpty
          ? series.seasons[0].episodes[0]
          : null;
      if (firstEp != null) {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => VideoPlayerScreen(
              videoUrl: firstEp.videoUrl,
              title: '${series.title} - ${firstEp.title}',
              mediaId: series.id,
              posterUrl: series.posterUrl,
            ),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);

    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      appBar: AppBar(
        backgroundColor: AppTheme.darkBackground,
        elevation: 0,
        title: Row(
          children: [
            Text(
              lang.t('watchlist', 'My Watchlist'),
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 20, color: Colors.white),
            ),
            if (_watchlist.isNotEmpty) ...[
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: AppTheme.primaryRed,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  '${_watchlist.length}',
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.white),
                ),
              ),
            ],
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: Colors.white70),
            onPressed: _loadWatchlist,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryRed))
          : _error != null
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.error_outline, size: 50, color: Colors.red),
                      const SizedBox(height: 12),
                      Text(_error!, style: const TextStyle(color: Colors.white70)),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: _loadWatchlist,
                        style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryRed),
                        child: const Text('Try Again'),
                      ),
                    ],
                  ),
                )
              : _watchlist.isEmpty
                  ? Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.bookmark_border, size: 70, color: Colors.white.withOpacity(0.2)),
                          const SizedBox(height: 16),
                          const Text(
                            'Your Watchlist is Empty',
                            style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
                          ),
                          const SizedBox(height: 8),
                          const Text(
                            'Save movies, series, and short dramas to watch later.',
                            style: TextStyle(color: AppTheme.textMuted, fontSize: 13),
                          ),
                          const SizedBox(height: 24),
                          ElevatedButton.icon(
                            onPressed: () => Navigator.pop(context),
                            icon: const Icon(Icons.movie, size: 18),
                            label: const Text('Explore Titles'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppTheme.primaryRed, foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            ),
                          ),
                        ],
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: _loadWatchlist,
                      color: AppTheme.primaryRed,
                      child: GridView.builder(
                        padding: const EdgeInsets.all(16),
                        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          childAspectRatio: 0.65,
                          crossAxisSpacing: 14,
                          mainAxisSpacing: 14,
                        ),
                        itemCount: _watchlist.length,
                        itemBuilder: (ctx, idx) {
                          final item = _watchlist[idx];
                          final id = item['_id']?.toString() ?? '';
                          final itemType = item['itemType']?.toString().toLowerCase() ?? '';
                          final media = item['movie'] ?? item['series'] ?? item['shortDrama'] ?? {};

                          final title = media['title']?.toString() ?? 'Untitled';
                          final poster = AppConfig.resolveImageUrl(media['posterUrl']?.toString() ?? '');
                          final rating = media['rating'] != null ? '${media['rating']}' : '';

                          String badge = 'Movie';
                          Color badgeColor = Colors.blue;
                          if (itemType == 'series') {
                            badge = 'Series';
                            badgeColor = Colors.purple;
                          } else if (itemType == 'short_drama') {
                            badge = 'Short';
                            badgeColor = Colors.orange;
                          }

                          return Stack(
                            children: [
                              GestureDetector(
                                onTap: () => _playItem(item),
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: AppTheme.surfaceCard,
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(color: Colors.white.withOpacity(0.08)),
                                    image: poster.isNotEmpty
                                        ? DecorationImage(
                                            image: NetworkImage(poster),
                                            fit: BoxFit.cover,
                                          )
                                        : null,
                                  ),
                                  child: Container(
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(14),
                                      gradient: LinearGradient(
                                        colors: [Colors.transparent, Colors.black.withOpacity(0.9)],
                                        begin: Alignment.topCenter,
                                        end: Alignment.bottomCenter,
                                      ),
                                    ),
                                    padding: const EdgeInsets.all(10),
                                    alignment: Alignment.bottomLeft,
                                    child: Column(
                                      mainAxisAlignment: MainAxisAlignment.end,
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                          decoration: BoxDecoration(
                                            color: badgeColor.withOpacity(0.85),
                                            borderRadius: BorderRadius.circular(6),
                                          ),
                                          child: Text(
                                            badge,
                                            style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold),
                                          ),
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          title,
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                                        ),
                                        if (rating.isNotEmpty) ...[
                                          const SizedBox(height: 2),
                                          Row(
                                            children: [
                                              const Icon(Icons.star, color: Colors.amber, size: 12),
                                              const SizedBox(width: 3),
                                              Text(rating, style: const TextStyle(color: Colors.white70, fontSize: 11)),
                                            ],
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                ),
                              ),

                              Positioned.fill(
                                child: Center(
                                  child: GestureDetector(
                                    onTap: () => _playItem(item),
                                    child: Container(
                                      padding: const EdgeInsets.all(10),
                                      decoration: BoxDecoration(
                                        shape: BoxShape.circle,
                                        color: Colors.black.withOpacity(0.6),
                                        border: Border.all(color: Colors.white30),
                                      ),
                                      child: const Icon(Icons.play_arrow, color: Colors.white, size: 24),
                                    ),
                                  ),
                                ),
                              ),

                              Positioned(
                                top: 6,
                                right: 6,
                                child: GestureDetector(
                                  onTap: () => _removeItem(id, idx),
                                  child: Container(
                                    padding: const EdgeInsets.all(6),
                                    decoration: BoxDecoration(
                                      color: Colors.black.withOpacity(0.7),
                                      shape: BoxShape.circle,
                                    ),
                                    child: const Icon(Icons.close, color: Colors.white70, size: 14),
                                  ),
                                ),
                              ),
                            ],
                          );
                        },
                      ),
                    ),
    );
  }
}

