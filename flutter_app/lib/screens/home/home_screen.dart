import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:carousel_slider/carousel_slider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/movie_provider.dart';
import '../../providers/language_provider.dart';
import '../../models/movie_model.dart';
import '../../models/series_model.dart';
import '../../widgets/movie_card_widget.dart';
import '../../widgets/banner_ad_widget.dart';
import '../detail/movie_detail_screen.dart';
import '../detail/series_detail_screen.dart';
import '../player/video_player_screen.dart';
import '../subscription/subscription_screen.dart';
import '../../services/api_service.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String _selectedGenre = 'All';
  final List<String> _genres = [
    'All',
    'Action',
    'Sci-Fi',
    'Drama',
    'Comedy',
    'Horror',
    'Romance',
    'Thriller',
  ];
  List<Map<String, dynamic>> _continueWatching = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<MovieProvider>(context, listen: false).fetchHomeData();
      _loadContinueWatching();
    });
  }

  Future<void> _loadContinueWatching() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString('dramora_continue_watching');
      List<Map<String, dynamic>> localList = [];
      if (raw != null && raw.isNotEmpty) {
        final List list = jsonDecode(raw);
        localList = list
            .map((e) => Map<String, dynamic>.from(e as Map))
            .where((e) => e['title'] != null)
            .toList();
      }

      final profileId = ApiService.activeProfileId;
      if (profileId != null) {
        try {
          final backendList = await ApiService().getWatchProgress(profileId);
          for (final bItem in backendList) {
            if (bItem is Map) {
              final mId = bItem['mediaId']?.toString();
              if (mId != null && !localList.any((l) => l['id'] == mId || l['mediaId'] == mId)) {
                final pos = (bItem['progress'] is num) ? (bItem['progress'] as num).toInt() : 0;
                final dur = (bItem['duration'] is num) ? (bItem['duration'] as num).toInt() : 100;
                final progressPercent = dur > 0 ? ((pos / dur) * 100).round() : 0;
                final minutesLeft = dur > 0 ? ((dur - pos) / 60).ceil().clamp(1, 999) : 1;
                localList.add({
                  'id': mId,
                  'mediaId': mId,
                  'title': bItem['title'] ?? '',
                  'posterUrl': bItem['poster'] ?? '',
                  'backdropUrl': bItem['poster'] ?? '',
                  'poster': bItem['poster'] ?? '',
                  'type': bItem['mediaType']?.toString().toLowerCase() ?? 'movie',
                  'progress': pos,
                  'currentTime': pos,
                  'duration': dur,
                  'progressPercent': progressPercent,
                  'minutesLeft': minutesLeft,
                  'videoUrl': bItem['videoUrl'] ?? '',
                  'episodeInfo': bItem['episodeInfo'],
                });
              }
            }
          }
        } catch (_) {}
      }

      if (mounted) {
        setState(() {
          _continueWatching = localList;
        });
      }
    } catch (_) {}
  }

  Future<void> _removeContinueWatchingItem(String id) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      setState(() {
        _continueWatching.removeWhere((item) => item['id'] == id || item['mediaId'] == id);
      });
      await prefs.setString('dramora_continue_watching', jsonEncode(_continueWatching));

      final profileId = ApiService.activeProfileId;
      if (profileId != null) {
        await ApiService().removeWatchProgress(profileId, id);
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final movieProvider = Provider.of<MovieProvider>(context);
    final lang = Provider.of<LanguageProvider>(context);

    if (movieProvider.isLoading && movieProvider.featured.isEmpty) {
      return const Scaffold(
        body: Center(
          child: CircularProgressIndicator(color: AppTheme.primaryRed),
        ),
      );
    }

    return Scaffold(
      body: RefreshIndicator(
        color: AppTheme.primaryRed,
        onRefresh: () => movieProvider.fetchHomeData(),
        child: CustomScrollView(
          slivers: [

            SliverAppBar(
              floating: true,
              pinned: false,
              backgroundColor: AppTheme.darkBackground.withOpacity(0.9),
              title: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.asset(
                      'assets/images/app_logo.png',
                      width: 28,
                      height: 28,
                      fit: BoxFit.contain,
                    ),
                  ),
                  const SizedBox(width: 8),
                  RichText(
                    text: const TextSpan(
                      style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900),
                      children: [
                        TextSpan(text: 'Dram', style: TextStyle(color: Colors.white)),
                        TextSpan(text: 'ora', style: TextStyle(color: AppTheme.primaryRed)),
                      ],
                    ),
                  ),
                ],
              ),
              actions: [
                if (movieProvider.isVipHeaderBadgeEnabled)
                  IconButton(
                    icon: const Icon(Icons.workspace_premium, color: AppTheme.accentGold),
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => const SubscriptionScreen()),
                      );
                    },
                  ),
              ],
            ),

            SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [

                  if (movieProvider.featured.isNotEmpty)
                    _buildHeroCarousel(movieProvider.featured, lang),

                  const SizedBox(height: 18),

                  _buildGenreFilterBar(),

                  if (_continueWatching.isNotEmpty) ...[
                    const SizedBox(height: 24),
                    _buildContinueWatchingSection(lang),
                  ],

                  const SizedBox(height: 24),

                  _buildSectionHeader(lang.t('trending', 'Trending Now')),
                  const SizedBox(height: 12),
                  SizedBox(
                    height: 230,
                    child: ListView.builder(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemCount: movieProvider.trending.length,
                      itemBuilder: (context, index) {
                        return MovieCardWidget(
                          movie: movieProvider.trending[index],
                          ranking: index < 10 ? index + 1 : null,
                        );
                      },
                    ),
                  ),

                  const SizedBox(height: 24),

                  if (movieProvider.isVipUpgradeBannerEnabled) ...[
                    _buildVipBanner(lang),
                    const SizedBox(height: 24),
                  ],

                  _buildSectionHeader(
                    _selectedGenre == 'All'
                        ? lang.t('popular', 'Popular Movies')
                        : '$_selectedGenre ${lang.t('movies', 'Movies')}',
                  ),
                  const SizedBox(height: 12),
                  Builder(builder: (context) {
                    final displayMovies = _selectedGenre == 'All'
                        ? movieProvider.movies
                        : movieProvider.movies.where((m) {
                            final g = _selectedGenre.toLowerCase();
                            return m.title.toLowerCase().contains(g) ||
                                m.description.toLowerCase().contains(g);
                          }).toList();

                    if (displayMovies.isEmpty) {
                      return Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 12.0),
                        child: Text(
                          lang.t('noResults', 'No movies found for this category.'),
                          style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                        ),
                      );
                    }

                    return SizedBox(
                      height: 230,
                      child: ListView.builder(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: displayMovies.length,
                        itemBuilder: (context, index) {
                          return MovieCardWidget(movie: displayMovies[index]);
                        },
                      ),
                    );
                  }),

                  if (movieProvider.featuredGenres.isNotEmpty) ...[
                    for (final cat in movieProvider.featuredGenres) ...[
                      Builder(builder: (context) {
                        final rawMovies = cat['movies'] as List? ?? [];
                        final List<MovieModel> catMovies = rawMovies.map((m) {
                          try {
                            return MovieModel.fromJson(Map<String, dynamic>.from(m as Map));
                          } catch (_) {
                            return null;
                          }
                        }).whereType<MovieModel>().toList();

                        if (catMovies.isEmpty) return const SizedBox.shrink();

                        final catName = cat['name']?.toString() ?? 'Featured Category';

                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const SizedBox(height: 24),
                            _buildSectionHeader(catName),
                            const SizedBox(height: 12),
                            SizedBox(
                              height: 230,
                              child: ListView.builder(
                                scrollDirection: Axis.horizontal,
                                padding: const EdgeInsets.symmetric(horizontal: 16),
                                itemCount: catMovies.length,
                                itemBuilder: (context, index) {
                                  return MovieCardWidget(movie: catMovies[index]);
                                },
                              ),
                            ),
                          ],
                        );
                      }),
                    ],
                  ],

                  if (movieProvider.series.isNotEmpty) ...[
                    const SizedBox(height: 24),
                    _buildSectionHeader(lang.t('series', 'Binge-Worthy TV Shows')),
                    const SizedBox(height: 12),
                    SizedBox(
                      height: 230,
                      child: ListView.builder(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: movieProvider.series.length,
                        itemBuilder: (context, index) {
                          return _buildSeriesCard(movieProvider.series[index]);
                        },
                      ),
                    ),
                  ],

                  const SizedBox(height: 16),
                  const Center(child: BannerAdWidget()),
                  const SizedBox(height: 24),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeroCarousel(List<MovieModel> movies, LanguageProvider lang) {
    return Column(
      children: [
        CarouselSlider.builder(
          itemCount: movies.length,
          options: CarouselOptions(
            height: 380,
            viewportFraction: 1.0,
            autoPlay: true,
            autoPlayInterval: const Duration(seconds: 5),
          ),
          itemBuilder: (context, index, realIndex) {
            final movie = movies[index];
            return Stack(
              fit: StackFit.expand,
              children: [
                CachedNetworkImage(
                  imageUrl: movie.backdropUrl,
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

                Positioned(
                  bottom: 20,
                  left: 16,
                  right: 16,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryRed,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          lang.t('featured', 'FEATURED PREMIERE'),
                          style: const TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        movie.title,
                        maxLines: 2,
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          const Icon(Icons.star, color: AppTheme.accentGold, size: 14),
                          const SizedBox(width: 4),
                          Text(
                            movie.rating.toString(),
                            style: const TextStyle(
                              color: AppTheme.accentGold,
                              fontWeight: FontWeight.bold,
                              fontSize: 12,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Text(
                            movie.releaseYear.toString(),
                            style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                          ),
                          const SizedBox(width: 12),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                            decoration: BoxDecoration(
                              color: Colors.white12,
                              borderRadius: BorderRadius.circular(3),
                            ),
                            child: Text(
                              movie.quality,
                              style: const TextStyle(fontSize: 10, color: Colors.white),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: ElevatedButton.icon(
                              onPressed: () {
                                Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) => VideoPlayerScreen(
                                      videoUrl: movie.videoUrl,
                                      title: movie.title,
                                      posterUrl: movie.backdropUrl.isNotEmpty ? movie.backdropUrl : movie.posterUrl,
                                      mediaId: movie.id,
                                      servers: movie.servers,
                                    ),
                                  ),
                                );
                              },
                              icon: const Icon(Icons.play_arrow_rounded, color: Colors.white),
                              label: Text(
                                lang.t('watchNow', 'Watch Now'),
                                style: const TextStyle(fontWeight: FontWeight.bold),
                              ),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppTheme.primaryRed,
                                foregroundColor: Colors.white,
                                padding: const EdgeInsets.symmetric(vertical: 12),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(10),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          OutlinedButton.icon(
                            onPressed: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => MovieDetailScreen(movie: movie),
                                ),
                              );
                            },
                            icon: const Icon(Icons.info_outline, color: Colors.white),
                            label: Text(lang.t('info', 'Info'), style: const TextStyle(color: Colors.white)),
                            style: OutlinedButton.styleFrom(
                              side: const BorderSide(color: AppTheme.borderColor),
                              padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 16),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            );
          },
        ),
      ],
    );
  }

  Widget _buildSectionHeader(String title, {IconData? icon, Color? iconColor}) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Text(
            title,
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: Colors.white,
            ),
          ),
          if (icon != null) ...[
            const SizedBox(width: 8),
            Icon(icon, size: 20, color: iconColor ?? AppTheme.primaryRed),
          ],
        ],
      ),
    );
  }

  Widget _buildVipBanner(LanguageProvider lang) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            AppTheme.primaryRed.withOpacity(0.3),
            AppTheme.surfaceCard,
          ],
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.primaryRed.withOpacity(0.5)),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppTheme.primaryRed.withOpacity(0.2),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(Icons.workspace_premium, color: AppTheme.accentGold, size: 28),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  lang.t('upgradeVip', 'Upgrade to Dramora VIP'),
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.white),
                ),
                const SizedBox(height: 2),
                Text(
                  lang.t('vipBenefits', 'Ad-Free \u2022 4K Ultra HD \u2022 All Devices'),
                  style: const TextStyle(fontSize: 11, color: AppTheme.textMuted),
                ),
              ],
            ),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const SubscriptionScreen()),
              );
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.primaryRed,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            ),
            child: Text(lang.t('upgrade', 'Upgrade'), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  Widget _buildSeriesCard(SeriesModel s) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => SeriesDetailScreen(series: s)),
        );
      },
      child: Container(
        width: 140,
        margin: const EdgeInsets.only(right: 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    height: 175,
                    width: 140,
                    decoration: BoxDecoration(
                      color: AppTheme.cardDark,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.white12),
                    ),
                    child: CachedNetworkImage(
                      imageUrl: s.posterUrl,
                      height: 175,
                      width: 140,
                      fit: BoxFit.cover,
                      placeholder: (context, url) => Container(
                        color: AppTheme.cardDark,
                        child: const Center(
                          child: Icon(Icons.tv_rounded, color: Colors.white24, size: 36),
                        ),
                      ),
                      errorWidget: (context, url, error) => Container(
                        color: AppTheme.cardDark,
                        child: const Center(
                          child: Icon(Icons.tv_rounded, color: Colors.white24, size: 36),
                        ),
                      ),
                    ),
                  ),
                ),
                Positioned(
                  top: 8,
                  left: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: AppTheme.primaryRed,
                      borderRadius: BorderRadius.circular(4),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.5),
                          blurRadius: 4,
                        ),
                      ],
                    ),
                    child: const Text(
                      'SERIES',
                      style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Colors.white),
                    ),
                  ),
                ),
                Positioned(
                  top: 8,
                  right: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(0.75),
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(color: Colors.white12),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.star_rounded, color: AppTheme.accentGold, size: 11),
                        const SizedBox(width: 2),
                        Text(
                          s.rating.toStringAsFixed(1),
                          style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: Colors.white),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              s.title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.white),
            ),
            const SizedBox(height: 2),
            Text(
              '${s.totalSeasons} Season${s.totalSeasons > 1 ? 's' : ''}',
              style: const TextStyle(color: AppTheme.textMuted, fontSize: 11),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildGenreFilterBar() {
    return SizedBox(
      height: 38,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: _genres.length,
        itemBuilder: (context, index) {
          final genre = _genres[index];
          final isSelected = _selectedGenre == genre;
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: GestureDetector(
              onTap: () {
                setState(() {
                  _selectedGenre = genre;
                });
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                decoration: BoxDecoration(
                  color: isSelected ? AppTheme.primaryRed : AppTheme.surfaceCard,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: isSelected ? AppTheme.primaryRed : AppTheme.borderColor,
                  ),
                  boxShadow: isSelected
                      ? [
                          BoxShadow(
                            color: AppTheme.primaryRed.withOpacity(0.4),
                            blurRadius: 8,
                            spreadRadius: 1,
                          )
                        ]
                      : null,
                ),
                child: Center(
                  child: Text(
                    genre,
                    style: TextStyle(
                      color: isSelected ? Colors.white : AppTheme.textMuted,
                      fontSize: 12,
                      fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildContinueWatchingSection(LanguageProvider lang) {
    if (_continueWatching.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(Icons.history_rounded, color: AppTheme.primaryRed, size: 20),
                  const SizedBox(width: 8),
                  Text(
                    lang.t('continueWatching', 'Continue Watching'),
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
              Text(
                '${_continueWatching.length} ${lang.t('inProgress', 'in progress')}',
                style: const TextStyle(color: AppTheme.textMuted, fontSize: 11),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 140,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: _continueWatching.length,
            itemBuilder: (context, index) {
              final item = _continueWatching[index];
              final num rawPos = item['progress'] ?? item['currentTime'] ?? 0;
              final num rawDur = item['duration'] ?? 100;
              final pos = rawPos.toInt();
              final dur = rawDur.toInt();
              final double progressPercent = (item['progressPercent'] is num)
                  ? (item['progressPercent'] as num).toDouble()
                  : (dur > 0 ? (pos / dur) * 100.0 : 0.0);
              final minutesLeft = item['minutesLeft'] ?? (dur > pos ? ((dur - pos) / 60).ceil() : 1);
              final videoUrl = item['videoUrl'] ?? item['url'] ?? '';
              final poster = item['poster'] ?? item['posterUrl'] ?? item['backdropUrl'] ?? '';
              final episodeInfo = item['episodeInfo'];
              final itemId = item['id']?.toString() ?? item['mediaId']?.toString() ?? '';

              return GestureDetector(
                onTap: () {
                  if (videoUrl.isNotEmpty) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => VideoPlayerScreen(
                          videoUrl: videoUrl,
                          title: item['title'] ?? 'Resume Playing',
                          posterUrl: poster,
                          mediaId: itemId,
                          startPosition: pos,
                        ),
                      ),
                    ).then((_) => _loadContinueWatching());
                  }
                },
                child: Container(
                  width: 220,
                  margin: const EdgeInsets.only(right: 12),
                  decoration: BoxDecoration(
                    color: AppTheme.surfaceCard,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: AppTheme.borderColor),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    children: [
                      Expanded(
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            CachedNetworkImage(
                              imageUrl: item['backdropUrl'] ?? poster,
                              fit: BoxFit.cover,
                              errorWidget: (_, __, ___) => Container(color: AppTheme.cardHover),
                            ),
                            Container(color: Colors.black38),
                            Center(
                              child: Container(
                                width: 36,
                                height: 36,
                                decoration: const BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: AppTheme.primaryRed,
                                ),
                                child: const Icon(Icons.play_arrow_rounded, color: Colors.white, size: 22),
                              ),
                            ),

                            if (episodeInfo != null && episodeInfo.toString().isNotEmpty)
                              Positioned(
                                top: 6,
                                left: 6,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: Colors.black.withOpacity(0.85),
                                    borderRadius: BorderRadius.circular(4),
                                    border: Border.all(color: Colors.white24),
                                  ),
                                  child: Text(
                                    episodeInfo.toString(),
                                    style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold),
                                  ),
                                ),
                              ),

                            Positioned(
                              top: 6,
                              right: 6,
                              child: GestureDetector(
                                onTap: () => _removeContinueWatchingItem(itemId),
                                child: Container(
                                  padding: const EdgeInsets.all(4),
                                  decoration: BoxDecoration(
                                    color: Colors.black.withOpacity(0.75),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.close_rounded, color: Colors.white70, size: 14),
                                ),
                              ),
                            ),

                            Positioned(
                              bottom: 0,
                              left: 0,
                              right: 0,
                              child: LinearProgressIndicator(
                                value: (progressPercent / 100.0).clamp(0.05, 1.0),
                                backgroundColor: Colors.white24,
                                valueColor: const AlwaysStoppedAnimation<Color>(AppTheme.primaryRed),
                                minHeight: 3.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                item['title'] ?? '',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 11,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                            Text(
                              '${minutesLeft}m ${lang.t('left', 'left')}',
                              style: const TextStyle(color: AppTheme.textMuted, fontSize: 10),
                            ),
                          ],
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
    );
  }
}

