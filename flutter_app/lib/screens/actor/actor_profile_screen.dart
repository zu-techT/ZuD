import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../core/theme/app_theme.dart';
import '../../models/movie_model.dart';
import '../../models/series_model.dart';
import '../../services/api_service.dart';
import '../detail/movie_detail_screen.dart';
import '../detail/series_detail_screen.dart';

class ActorProfileScreen extends StatefulWidget {
  final String actorName;
  final String? profileUrl;

  const ActorProfileScreen({
    super.key,
    required this.actorName,
    this.profileUrl,
  });

  @override
  State<ActorProfileScreen> createState() => _ActorProfileScreenState();
}

class _ActorProfileScreenState extends State<ActorProfileScreen> {
  final ApiService _apiService = ApiService();
  bool _loading = true;
  List<MovieModel> _movies = [];
  List<SeriesModel> _series = [];
  String? _resolvedAvatar;
  String _selectedFilter = 'all';

  @override
  void initState() {
    super.initState();
    _resolvedAvatar = widget.profileUrl;
    _fetchFilmography();
  }

  Future<void> _fetchFilmography() async {
    try {
      final results = await Future.wait([
        _apiService.getMovies(actor: widget.actorName),
        _apiService.getSeries(actor: widget.actorName),
      ]);

      if (mounted) {
        setState(() {
          _movies = results[0] as List<MovieModel>;
          _series = results[1] as List<SeriesModel>;
          _loading = false;

          if (_resolvedAvatar == null || _resolvedAvatar!.isEmpty) {
            for (final m in _movies) {
              for (final c in m.cast) {
                if (c.name.toLowerCase() == widget.actorName.toLowerCase() &&
                    c.profileUrl.isNotEmpty) {
                  _resolvedAvatar = c.profileUrl;
                  break;
                }
              }
              if (_resolvedAvatar != null) break;
            }
          }
          if (_resolvedAvatar == null || _resolvedAvatar!.isEmpty) {
            for (final s in _series) {
              for (final c in s.cast) {
                if (c.name.toLowerCase() == widget.actorName.toLowerCase() &&
                    c.profileUrl.isNotEmpty) {
                  _resolvedAvatar = c.profileUrl;
                  break;
                }
              }
              if (_resolvedAvatar != null) break;
            }
          }
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final totalWorks = _movies.length + _series.length;

    return Scaffold(
      backgroundColor: AppTheme.darkBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(
          widget.actorName,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
        ),
      ),
      body: _loading
          ? const Center(
              child: CircularProgressIndicator(color: AppTheme.primaryRed),
            )
          : SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Center(
                    child: Container(
                      width: 120,
                      height: 120,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: AppTheme.primaryRed, width: 3),
                        boxShadow: [
                          BoxShadow(
                            color: AppTheme.primaryRed.withOpacity(0.35),
                            blurRadius: 20,
                            spreadRadius: 2,
                          ),
                        ],
                      ),
                      child: ClipOval(
                        child: _resolvedAvatar != null && _resolvedAvatar!.isNotEmpty
                            ? CachedNetworkImage(
                                imageUrl: _resolvedAvatar!,
                                fit: BoxFit.cover,
                                placeholder: (context, url) => Container(
                                  color: AppTheme.cardDark,
                                  child: const Icon(Icons.person, color: Colors.white54, size: 50),
                                ),
                                errorWidget: (context, url, error) => Container(
                                  color: AppTheme.cardDark,
                                  child: const Icon(Icons.person, color: Colors.white54, size: 50),
                                ),
                              )
                            : Container(
                                color: AppTheme.cardDark,
                                child: const Icon(Icons.person, color: Colors.white54, size: 50),
                              ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    widget.actorName,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppTheme.primaryRed.withOpacity(0.2),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: AppTheme.primaryRed.withOpacity(0.4)),
                    ),
                    child: const Text(
                      'STAR ARTIST',
                      style: TextStyle(
                        color: AppTheme.primaryRed,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 1.2,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      _buildStatChip('$totalWorks', 'Titles'),
                      const SizedBox(width: 12),
                      _buildStatChip('${_movies.length}', 'Movies'),
                      const SizedBox(width: 12),
                      _buildStatChip('${_series.length}', 'TV Shows'),
                    ],
                  ),
                  const SizedBox(height: 24),
                  Row(
                    children: [
                      _buildFilterButton('all', 'All ($totalWorks)'),
                      const SizedBox(width: 8),
                      _buildFilterButton('movies', 'Movies (${_movies.length})'),
                      const SizedBox(width: 8),
                      _buildFilterButton('series', 'Series (${_series.length})'),
                    ],
                  ),
                  const SizedBox(height: 16),
                  if (totalWorks == 0)
                    Container(
                      padding: const EdgeInsets.all(32),
                      alignment: Alignment.center,
                      child: const Column(
                        children: [
                          Icon(Icons.movie_filter_outlined, color: AppTheme.textMuted, size: 48),
                          SizedBox(height: 12),
                          Text(
                            'No titles found for this artist',
                            style: TextStyle(color: AppTheme.textMuted, fontSize: 14),
                          ),
                        ],
                      ),
                    )
                  else
                    _buildContentGrid(),
                  const SizedBox(height: 32),
                ],
              ),
            ),
    );
  }

  Widget _buildStatChip(String value, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.white12),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16, color: Colors.white),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: const TextStyle(fontSize: 10, color: AppTheme.textMuted, fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterButton(String key, String title) {
    final isSelected = _selectedFilter == key;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _selectedFilter = key),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: isSelected ? AppTheme.primaryRed : AppTheme.cardDark,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: isSelected ? AppTheme.primaryRed : Colors.white12,
            ),
          ),
          alignment: Alignment.center,
          child: Text(
            title,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.bold,
              color: isSelected ? Colors.white : AppTheme.textMuted,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildContentGrid() {
    final List<Widget> cards = [];

    if (_selectedFilter == 'all' || _selectedFilter == 'movies') {
      for (final m in _movies) {
        cards.add(
          GestureDetector(
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => MovieDetailScreen(movie: m)),
            ),
            child: _buildItemPoster(m.posterUrl, m.title, '${m.releaseYear} • ★ ${m.rating}', 'MOVIE'),
          ),
        );
      }
    }

    if (_selectedFilter == 'all' || _selectedFilter == 'series') {
      for (final s in _series) {
        cards.add(
          GestureDetector(
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => SeriesDetailScreen(series: s)),
            ),
            child: _buildItemPoster(s.posterUrl, s.title, '${s.totalSeasons} Season • ★ ${s.rating}', 'SERIES'),
          ),
        );
      }
    }

    return GridView.count(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisCount: 3,
      childAspectRatio: 0.52,
      crossAxisSpacing: 10,
      mainAxisSpacing: 12,
      children: cards,
    );
  }

  Widget _buildItemPoster(String posterUrl, String title, String subtitle, String type) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Stack(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: CachedNetworkImage(
                  imageUrl: posterUrl,
                  fit: BoxFit.cover,
                  width: double.infinity,
                  height: double.infinity,
                  placeholder: (context, url) => Container(
                    color: AppTheme.cardDark,
                    child: const Center(
                      child: Icon(Icons.movie, color: Colors.white24, size: 28),
                    ),
                  ),
                  errorWidget: (context, url, error) => Container(
                    color: AppTheme.cardDark,
                    child: const Center(
                      child: Icon(Icons.movie, color: Colors.white24, size: 28),
                    ),
                  ),
                ),
              ),
              Positioned(
                top: 6,
                left: 6,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                  decoration: BoxDecoration(
                    color: type == 'SERIES' ? AppTheme.primaryRed : Colors.black87,
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: Text(
                    type,
                    style: const TextStyle(
                      fontSize: 8,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 6),
        Text(
          title,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.white),
        ),
        Text(
          subtitle,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(color: AppTheme.textMuted, fontSize: 10),
        ),
      ],
    );
  }
}
