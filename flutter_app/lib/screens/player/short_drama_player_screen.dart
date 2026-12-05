import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';
import 'package:provider/provider.dart';
import 'package:preload_page_view/preload_page_view.dart';
import '../../providers/auth_provider.dart';
import '../../models/short_drama_model.dart';
import '../../models/short_drama_episode_model.dart';
import '../../services/api_service.dart';
import '../../core/config/app_config.dart';
import '../../core/theme/app_theme.dart';
import 'package:share_plus/share_plus.dart';

class ShortDramaPlayerScreen extends StatefulWidget {
  final ShortDramaModel drama;
  final int initialIndex;

  const ShortDramaPlayerScreen({super.key, required this.drama, this.initialIndex = 0});

  @override
  State<ShortDramaPlayerScreen> createState() => _ShortDramaPlayerScreenState();
}

class _ShortDramaPlayerScreenState extends State<ShortDramaPlayerScreen> {
  late PreloadPageController _pageController;
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialIndex;
    _pageController = PreloadPageController(initialPage: _currentIndex);
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _showEpisodesDrawer() {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final isVip = authProvider.user?.isVip == true;

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (context) {
        return Container(
          height: MediaQuery.of(context).size.height * 0.6,
          decoration: const BoxDecoration(
            color: Color(0xFF1c1c24),
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            children: [
              Container(
                margin: const EdgeInsets.symmetric(vertical: 12),
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.white24,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      "${widget.drama.episodes.length} Episodes",
                      style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close, color: Colors.white54),
                      onPressed: () => Navigator.pop(context),
                    )
                  ],
                ),
              ),
              const Divider(color: Colors.white10),
              Expanded(
                child: ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: widget.drama.episodes.length,
                  itemBuilder: (context, index) {
                    final ep = widget.drama.episodes[index];
                    final isPlaying = index == _currentIndex;
                    final isLockedPremium = !ep.isUnlocked && !isVip;
                    
                    return ListTile(
                      onTap: () {
                        Navigator.pop(context);
                        _pageController.animateToPage(index, duration: const Duration(milliseconds: 300), curve: Curves.easeInOut);
                      },
                      tileColor: isPlaying ? Colors.red.withOpacity(0.1) : Colors.transparent,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                      leading: Container(
                        width: 40,
                        alignment: Alignment.center,
                        child: Text(
                          "${ep.episodeNumber}",
                          style: TextStyle(
                            color: isPlaying ? Colors.red : Colors.white54,
                            fontWeight: FontWeight.bold,
                            fontSize: 18
                          ),
                        ),
                      ),
                      title: Text(
                        ep.title,
                        style: TextStyle(
                          color: isPlaying ? Colors.red : Colors.white,
                          fontWeight: isPlaying ? FontWeight.bold : FontWeight.normal
                        ),
                      ),
                      trailing: ep.isLockedSequentially 
                          ? const Icon(Icons.lock_outline, color: Colors.white24, size: 20)
                          : isLockedPremium 
                              ? const Icon(Icons.lock, color: Colors.amber, size: 20)
                              : isPlaying 
                                  ? const Icon(Icons.play_circle_fill, color: Colors.red)
                                  : null,
                    );
                  },
                ),
              )
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          PreloadPageView.builder(
            controller: _pageController,
            scrollDirection: Axis.vertical,
            preloadPagesCount: 2,
            itemCount: widget.drama.episodes.length,
            onPageChanged: (index) {
              setState(() {
                _currentIndex = index;
              });
            },
            itemBuilder: (context, index) {
              return DramaEpisodePlayer(
                episode: widget.drama.episodes[index],
                drama: widget.drama,
                isActive: _currentIndex == index,
                onOpenEpisodes: _showEpisodesDrawer,
                onUnlockSuccess: () {

                  setState(() {
                    widget.drama.episodes[index] = ShortDramaEpisode(
                      id: widget.drama.episodes[index].id,
                      title: widget.drama.episodes[index].title,
                      episodeNumber: widget.drama.episodes[index].episodeNumber,
                      videoUrl: widget.drama.episodes[index].videoUrl,
                      duration: widget.drama.episodes[index].duration,
                      isFree: widget.drama.episodes[index].isFree,
                      isUnlocked: true,
                      isLockedSequentially: false,
                    );
                  });
                },
              );
            },
          ),
          Positioned(
            top: 40,
            left: 16,
            child: IconButton(
              icon: const Icon(Icons.arrow_back_ios, color: Colors.white),
              onPressed: () => Navigator.pop(context),
            ),
          ),
        ],
      ),
    );
  }
}

class DramaEpisodePlayer extends StatefulWidget {
  final ShortDramaEpisode episode;
  final ShortDramaModel drama;
  final bool isActive;
  final VoidCallback onOpenEpisodes;
  final VoidCallback onUnlockSuccess;

  const DramaEpisodePlayer({
    super.key,
    required this.episode,
    required this.drama,
    required this.isActive,
    required this.onOpenEpisodes,
    required this.onUnlockSuccess,
  });

  @override
  State<DramaEpisodePlayer> createState() => _DramaEpisodePlayerState();
}

class _DramaEpisodePlayerState extends State<DramaEpisodePlayer> {
    VideoPlayerController? _controller;
    bool _isLockedPremium = false;
    bool _isLockedSequentially = false;
    bool _isLiked = false;
    bool _isUnlockingAd = false;
    bool _isInitializing = false;
    bool _isInWatchlist = false;
  
    @override
    void didChangeDependencies() {
      super.didChangeDependencies();
      if (_controller == null && !_isInitializing) _checkStatusAndInitialize();
    }
  
    void _checkStatusAndInitialize() async {
      final isVip = Provider.of<AuthProvider>(context, listen: false).user?.isVip == true;
      
      if (widget.episode.isLockedSequentially) {
        setState(() { _isLockedSequentially = true; _isLockedPremium = false; });
        return;
      }
  
      if (!widget.episode.isUnlocked && !isVip) {
        setState(() { _isLockedPremium = true; _isLockedSequentially = false; });
        return;
      }
  
      setState(() { _isLockedPremium = false; _isLockedSequentially = false; _isInitializing = true; });
  
      final checkRes = await ApiService().checkInWatchlistMap(widget.drama.id, 'short_drama');
      if (mounted) setState(() { _isInWatchlist = checkRes['isInWatchlist']; });

      final String fullVideoUrl = AppConfig.resolveMediaUrl(widget.episode.videoUrl);
      _controller = VideoPlayerController.networkUrl(Uri.parse(fullVideoUrl))
        ..initialize().then((_) {
          if (mounted) {
            setState(() { _isInitializing = false; });
            if (widget.isActive) {
              _controller?.play();
              ApiService().trackShortDramaView(widget.drama.id, widget.episode.id);
            }
            _controller?.setLooping(true);
          }
        }).catchError((_) {
          if (mounted) setState(() { _isInitializing = false; });
        });
    }
  
    @override
    void didUpdateWidget(DramaEpisodePlayer oldWidget) {
      super.didUpdateWidget(oldWidget);
      if (widget.isActive && !oldWidget.isActive) {
        _controller?.play();
      } else if (!widget.isActive && oldWidget.isActive) {
        _controller?.pause();
      }
      if (widget.episode.id != oldWidget.episode.id) {
        _controller?.dispose();
        _controller = null;
        _isInitializing = false;
        _checkStatusAndInitialize();
      }
    }
  
    @override
    void dispose() {
      _controller?.dispose();
      super.dispose();
    }
  
    Future<void> _unlockWithAd() async {
      setState(() => _isUnlockingAd = true);
      try {
        final res = await ApiService().unlockShortDramaEpisode(widget.drama.id, widget.episode.id);
        if (res['success'] == true && mounted) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Unlocked successfully!')));
          widget.onUnlockSuccess();
        } else if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res['message'] ?? 'Failed to unlock')));
        }
      } catch (e) {
        if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
      } finally {
        if (mounted) setState(() => _isUnlockingAd = false);
      }
    }
  
    @override
    Widget build(BuildContext context) {
      if (_isLockedSequentially) {
        return Container(
          color: Colors.black,
          child: const Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.lock_clock, color: Colors.white54, size: 64),
                SizedBox(height: 16),
                Text('Unlock previous episode first', style: TextStyle(color: Colors.white, fontSize: 16)),
              ],
            ),
          ),
        );
      }
  
      if (_isLockedPremium) {
        return Container(
          color: Colors.black,
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (widget.drama.posterUrl.isNotEmpty)
                Opacity(
                  opacity: 0.3,
                  child: Image.network(widget.drama.posterUrl, fit: BoxFit.cover),
                ),
              Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.workspace_premium, color: Colors.amber, size: 80),
                    const SizedBox(height: 16),
                    const Text('Premium Content', style: TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 32),
                    ElevatedButton.icon(
                      onPressed: () => Navigator.pushNamed(context, '/subscription'),
                      icon: const Icon(Icons.star),
                      label: const Text('Upgrade Now (VIP)'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.amber,
                        foregroundColor: Colors.black,
                        padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 12),
                        textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                    ),
                    const SizedBox(height: 16),
                    OutlinedButton.icon(
                      onPressed: _isUnlockingAd ? null : _unlockWithAd,
                      icon: _isUnlockingAd 
                        ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Icon(Icons.play_circle_outline),
                      label: Text(_isUnlockingAd ? 'Loading Ad...' : 'Unlock with Ad'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: Colors.white,
                        side: const BorderSide(color: Colors.white54),
                        padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 12),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      }
  
      return GestureDetector(
        onTap: () {
          if (_controller != null && _controller!.value.isInitialized) {
            _controller!.value.isPlaying ? _controller!.pause() : _controller!.play();
            setState(() {});
          }
        },
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (_controller != null && _controller!.value.isInitialized)
              FittedBox(
                fit: BoxFit.cover,
                child: SizedBox(
                  width: _controller!.value.size.width,
                  height: _controller!.value.size.height,
                  child: VideoPlayer(_controller!),
                ),
              )
            else
              Container(
                color: Colors.black,
                child: const Center(child: CircularProgressIndicator(color: AppTheme.primaryRed)),
              ),
            
            if (_controller != null && _controller!.value.isInitialized && !_controller!.value.isPlaying)
              const Center(
                child: Icon(Icons.play_arrow, color: Colors.white54, size: 80),
              ),

            Positioned(
              right: 16,
              bottom: 100,
              child: IgnorePointer(
                ignoring: false,
                child: Column(
                  children: [
                    _buildActionButton(
                      _isLiked ? Icons.favorite : Icons.favorite_border,
                      "Like",
                      color: _isLiked ? Colors.red : Colors.white,
                      onTap: () async {
                        final nextState = !_isLiked;
                        setState(() => _isLiked = nextState);
                        await ApiService().likeShortDramaEpisode(widget.drama.id, widget.episode.id, increment: nextState);
                      },
                    ),
                    const SizedBox(height: 16),
                    _buildActionButton(
                      _isInWatchlist ? Icons.playlist_add_check : Icons.playlist_add,
                      "My List",
                      color: _isInWatchlist ? AppTheme.primaryRed : Colors.white,
                      onTap: () async {
                        final nextState = !_isInWatchlist;
                        setState(() => _isInWatchlist = nextState);
                        final profileId = Provider.of<AuthProvider>(context, listen: false).user?.profiles.first.id ?? '';
                        await ApiService().toggleLike(profileId, widget.drama.id, 'short_drama');
                      },
                    ),
                    const SizedBox(height: 16),
                    _buildActionButton(Icons.comment, "Comments", onTap: () {
                      _showCommentsModal(context);
                    }),
                    const SizedBox(height: 16),
                    _buildActionButton(Icons.share, "Share", onTap: () {
                      _shareDramaEpisode(context);
                    }),
                    const SizedBox(height: 16),
                    GestureDetector(
                      onTap: widget.onOpenEpisodes,
                      child: Column(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: Colors.black.withOpacity(0.4),
                            ),
                            child: const Icon(Icons.video_library, color: Colors.white, size: 28),
                          ),
                          const SizedBox(height: 4),
                          const Text("Episodes", style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),

            Positioned(
              left: 16,
              bottom: 20,
              right: 80,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.drama.title,
                    style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    "Ep. ${widget.episode.episodeNumber}: ${widget.episode.title}",
                    style: const TextStyle(color: Colors.white70, fontSize: 14),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }
  
    Widget _buildActionButton(IconData icon, String label, {Color color = Colors.white, VoidCallback? onTap}) {
      return GestureDetector(
        onTap: onTap,
        child: Column(
          children: [
            Icon(icon, color: color, size: 32),
            const SizedBox(height: 4),
            Text(label, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
          ],
        ),
      );
    }
  
    void _shareDramaEpisode(BuildContext ctx) {
      final link = '${AppConfig.serverOrigin}/shorts/${widget.drama.id}?ep=${widget.episode.episodeNumber}';
      try {
        Share.share(link);
      } catch (e) {
        ScaffoldMessenger.of(ctx).showSnackBar(const SnackBar(content: Text('Could not share right now.')));
      }
    }
  
    void _showCommentsModal(BuildContext ctx) {
      showModalBottomSheet(
        context: ctx,
        backgroundColor: const Color(0xFF1c1c24),
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        ),
        builder: (bCtx) => const Padding(
          padding: EdgeInsets.all(40),
          child: Center(
             child: Text("Comments are disabled.", style: TextStyle(color: Colors.white, fontSize: 16)),
          )
        ),
      );
    }
}

