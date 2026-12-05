import 'dart:async';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:video_player/video_player.dart';
import 'package:simple_pip_mode/simple_pip.dart';
import 'package:wakelock_plus/wakelock_plus.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/config/app_config.dart';
import '../../models/movie_model.dart' show VideoServer;
import '../../models/series_model.dart';
import 'widgets/player_server_sheet.dart';
import 'widgets/player_episodes_sheet.dart';
import 'widgets/player_next_episode_overlay.dart';
import 'widgets/player_controls_overlay.dart';
import 'widgets/player_info_section.dart';

class VideoPlayerScreen extends StatefulWidget {
  final String videoUrl;
  final String title;
  final String? posterUrl;
  final String? mediaId;
  final List<VideoServer>? servers;
  final int? startPosition;
  final SeriesModel? series;
  final List<EpisodeModel>? episodes;
  final EpisodeModel? initialEpisode;

  const VideoPlayerScreen({
    super.key,
    required this.videoUrl,
    required this.title,
    this.posterUrl,
    this.mediaId,
    this.servers,
    this.startPosition,
    this.series,
    this.episodes,
    this.initialEpisode,
  });

  @override
  State<VideoPlayerScreen> createState() => _VideoPlayerScreenState();
}

class _VideoPlayerScreenState extends State<VideoPlayerScreen> with SingleTickerProviderStateMixin {
  VideoPlayerController? _videoPlayerController;
  bool _hasError = false;
  String _errorMessage = '';
  bool _isLoading = true;
  String _currentVideoUrl = '';
  int _currentServerIndex = 0;
  List<StreamingServerItem> _serverList = [];
  String _currentTitle = '';

  EpisodeModel? _currentEpisode;
  List<EpisodeModel> _allEpisodes = [];
  int _selectedSeasonNumber = 1;
  bool _showNextEpisodePrompt = false;
  int _nextEpisodeCountdown = 5;
  Timer? _nextEpisodeCountdownTimer;
  bool _nextEpisodeAutoTriggered = false;

  bool _showControls = true;
  Timer? _controlsTimer;
  Timer? _progressTimer;
  double _playbackSpeed = 1.0;
  BoxFit _videoFit = BoxFit.contain;
  bool _isLandscape = false;

  bool get _isSeries => _allEpisodes.isNotEmpty;

  EpisodeModel? get _nextEpisode {
    if (_currentEpisode == null || _allEpisodes.isEmpty) return null;
    final currentIdx = _allEpisodes.indexWhere((e) => e.id == _currentEpisode!.id);
    if (currentIdx >= 0 && currentIdx + 1 < _allEpisodes.length) {
      return _allEpisodes[currentIdx + 1];
    }
    return null;
  }

  List<int> get _availableSeasons {
    if (widget.series?.seasons != null && widget.series!.seasons.isNotEmpty) {
      final list = widget.series!.seasons.map((s) => s.seasonNumber).toSet().toList();
      list.sort();
      return list;
    }
    if (_allEpisodes.isNotEmpty) {
      final set = _allEpisodes.map((e) => e.seasonNumber).toSet().toList();
      set.sort();
      return set;
    }
    return [1];
  }

  List<EpisodeModel> get _currentSeasonEpisodes {
    return _allEpisodes.where((e) => e.seasonNumber == _selectedSeasonNumber).toList();
  }

  @override
  void initState() {
    super.initState();
    try {
      WakelockPlus.enable();
    } catch (_) {}

    _currentTitle = widget.title;

    if (widget.episodes != null && widget.episodes!.isNotEmpty) {
      _allEpisodes = List.from(widget.episodes!);
      _allEpisodes.sort((a, b) {
        final sComp = a.seasonNumber.compareTo(b.seasonNumber);
        if (sComp != 0) return sComp;
        return a.episodeNumber.compareTo(b.episodeNumber);
      });
      _currentEpisode = widget.initialEpisode ?? _allEpisodes.first;
      _selectedSeasonNumber = _currentEpisode?.seasonNumber ?? 1;
      _currentTitle = widget.series != null
          ? '${widget.series!.title} - S${_currentEpisode!.seasonNumber}:E${_currentEpisode!.episodeNumber} ${_currentEpisode!.title}'
          : 'E${_currentEpisode!.episodeNumber}: ${_currentEpisode!.title}';
    }

    _initServersAndPlayer();
  }

  void _initServersAndPlayer() {
    final activeEp = _currentEpisode;
    if (activeEp != null) {
      _currentVideoUrl = activeEp.videoUrl;
      if (activeEp.servers.isNotEmpty) {
        _serverList = activeEp.servers
            .map((s) => StreamingServerItem(name: s.name, url: s.url, quality: s.quality))
            .toList();
        _currentServerIndex = 0;
      } else {
        _serverList = [
          StreamingServerItem(name: 'Server 1 (Primary)', url: activeEp.videoUrl, quality: '4K UHD'),
        ];
        _currentServerIndex = 0;
      }
    } else if (widget.servers != null && widget.servers!.isNotEmpty) {
      _serverList = widget.servers!
          .map((s) => StreamingServerItem(name: s.name, url: s.url, quality: s.quality))
          .toList();
      final idx = _serverList.indexWhere((s) => s.url == widget.videoUrl);
      _currentServerIndex = idx >= 0 ? idx : 0;
      _currentVideoUrl = _serverList[_currentServerIndex].url;
    } else {
      _currentVideoUrl = widget.videoUrl;
      _serverList = [
        StreamingServerItem(name: 'Server 1 (Primary)', url: widget.videoUrl, quality: '4K UHD'),
      ];
      _currentServerIndex = 0;
    }

    _loadCurrentStream();
  }

  bool _isEmbedUrl(String url) {
    final lower = url.toLowerCase().trim();
    return lower.contains('<iframe') || lower.contains('/embed/');
  }

  Future<void> _loadCurrentStream() async {
    _controlsTimer?.cancel();
    _nextEpisodeCountdownTimer?.cancel();
    _showNextEpisodePrompt = false;
    _nextEpisodeAutoTriggered = false;

    _videoPlayerController?.removeListener(_videoListener);
    _videoPlayerController?.dispose();
    _videoPlayerController = null;

    if (!mounted) return;
    setState(() {
      _isLoading = true;
      _hasError = false;
      _showControls = true;
    });

    if (_isEmbedUrl(_currentVideoUrl)) {
      if (mounted) setState(() => _isLoading = false);
      return;
    }

    final isLocal = _currentVideoUrl.startsWith('/data/') ||
        _currentVideoUrl.startsWith('/storage/') ||
        _currentVideoUrl.startsWith('/var/mobile/') ||
        _currentVideoUrl.startsWith('file://') ||
        RegExp(r'^[a-zA-Z]:[\\/]').hasMatch(_currentVideoUrl) ||
        (!_currentVideoUrl.startsWith('http') && !_currentVideoUrl.startsWith('/') && File(_currentVideoUrl).existsSync());

    try {
      VideoPlayerController controller;

      if (isLocal) {
        final cleanPath = _currentVideoUrl.replaceFirst('file://', '');
        final file = File(cleanPath);
        if (!await file.exists()) {
          if (mounted) {
            setState(() {
              _hasError = true;
              _errorMessage = 'Downloaded video file was not found on device storage.';
              _isLoading = false;
            });
          }
          return;
        }
        controller = VideoPlayerController.file(file);
      } else {
        final resolvedUrl = AppConfig.resolveMediaUrl(_currentVideoUrl);
        if (resolvedUrl.isEmpty) {
          if (mounted) {
            setState(() {
              _hasError = true;
              _errorMessage = 'Streaming video URL is invalid.';
              _isLoading = false;
            });
          }
          return;
        }
        controller = VideoPlayerController.networkUrl(Uri.parse(resolvedUrl));
      }

      _videoPlayerController = controller;
      await controller.initialize();
      if (widget.startPosition != null && widget.startPosition! > 0) {
        await controller.seekTo(Duration(seconds: widget.startPosition!));
      }
      controller.addListener(_videoListener);
      await controller.play();
      await controller.setPlaybackSpeed(_playbackSpeed);

      if (mounted) {
        setState(() => _isLoading = false);
        _startHideControlsTimer();
        _startProgressTimer();
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _hasError = true;
          _errorMessage = 'Failed to load video stream: ${e.toString()}';
          _isLoading = false;
        });
      }
    }
  }

  void _videoListener() {
    if (!mounted || _videoPlayerController == null) return;
    final value = _videoPlayerController!.value;

    if (value.isInitialized && value.duration > Duration.zero) {
      final remaining = value.duration - value.position;
      if (remaining <= const Duration(seconds: 15) &&
          !_nextEpisodeAutoTriggered &&
          _nextEpisode != null &&
          value.isPlaying) {
        _triggerNextEpisodeCountdown();
      }
    }
    setState(() {});
  }

  void _triggerNextEpisodeCountdown() {
    _nextEpisodeAutoTriggered = true;
    setState(() {
      _showNextEpisodePrompt = true;
      _nextEpisodeCountdown = 10;
    });

    _nextEpisodeCountdownTimer?.cancel();
    _nextEpisodeCountdownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_nextEpisodeCountdown <= 1) {
        timer.cancel();
        if (_nextEpisode != null) {
          _playEpisode(_nextEpisode!);
        }
      } else {
        setState(() => _nextEpisodeCountdown--);
      }
    });
  }

  void _playEpisode(EpisodeModel ep) {
    _saveProgress();
    setState(() {
      _currentEpisode = ep;
      _currentVideoUrl = ep.videoUrl;
      _currentTitle = widget.series != null
          ? '${widget.series!.title} - S${ep.seasonNumber}:E${ep.episodeNumber} ${ep.title}'
          : 'E${ep.episodeNumber}: ${ep.title}';
      if (ep.servers.isNotEmpty) {
        _serverList = ep.servers
            .map((s) => StreamingServerItem(name: s.name, url: s.url, quality: s.quality))
            .toList();
        _currentServerIndex = 0;
      } else {
        _serverList = [
          StreamingServerItem(name: 'Server 1 (Primary)', url: ep.videoUrl, quality: '4K UHD'),
        ];
        _currentServerIndex = 0;
      }
    });
    _loadCurrentStream();
  }

  void _startHideControlsTimer() {
    _controlsTimer?.cancel();
    _controlsTimer = Timer(const Duration(seconds: 4), () {
      if (mounted && (_videoPlayerController?.value.isPlaying ?? false)) {
        setState(() => _showControls = false);
      }
    });
  }

  void _toggleControls() {
    setState(() => _showControls = !_showControls);
    if (_showControls) {
      _startHideControlsTimer();
    } else {
      _controlsTimer?.cancel();
    }
  }

  void _togglePlayPause() {
    if (_videoPlayerController == null) return;
    if (_videoPlayerController!.value.isPlaying) {
      _videoPlayerController!.pause();
      setState(() => _showControls = true);
      _controlsTimer?.cancel();
    } else {
      _videoPlayerController!.play();
      _startHideControlsTimer();
    }
    setState(() {});
  }

  void _seekRelative(int seconds) {
    if (_videoPlayerController == null || !_videoPlayerController!.value.isInitialized) return;
    final current = _videoPlayerController!.value.position;
    final target = current + Duration(seconds: seconds);
    final duration = _videoPlayerController!.value.duration;
    if (target < Duration.zero) {
      _videoPlayerController!.seekTo(Duration.zero);
    } else if (target > duration) {
      _videoPlayerController!.seekTo(duration);
    } else {
      _videoPlayerController!.seekTo(target);
    }
    _startHideControlsTimer();
  }

  void _cycleSpeed() {
    final speeds = [0.75, 1.0, 1.25, 1.5, 2.0];
    int nextIdx = (speeds.indexOf(_playbackSpeed) + 1) % speeds.length;
    _playbackSpeed = speeds[nextIdx];
    _videoPlayerController?.setPlaybackSpeed(_playbackSpeed);
    setState(() {});
  }

  void _setLandscape(bool landscape) {
    _isLandscape = landscape;
    if (landscape) {
      SystemChrome.setPreferredOrientations([
        DeviceOrientation.landscapeLeft,
        DeviceOrientation.landscapeRight,
      ]);
      SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
    } else {
      SystemChrome.setPreferredOrientations([
        DeviceOrientation.portraitUp,
      ]);
      SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    }
    setState(() {});
  }

  void _toggleOrientation() => _setLandscape(!_isLandscape);

  void _toggleFit() {
    setState(() {
      _videoFit = _videoFit == BoxFit.contain ? BoxFit.cover : BoxFit.contain;
    });
  }

  void _switchServer(int index) {
    if (index < 0 || index >= _serverList.length) return;
    _saveProgress();
    setState(() {
      _currentServerIndex = index;
      _currentVideoUrl = _serverList[index].url;
    });
    _loadCurrentStream();
  }

  void _startProgressTimer() {
    _progressTimer?.cancel();
    _progressTimer = Timer.periodic(const Duration(seconds: 15), (_) {
      _saveProgress();
    });
  }

  Future<void> _saveProgress() async {
    if (_videoPlayerController == null || !_videoPlayerController!.value.isInitialized) return;
    try {
      final posSec = _videoPlayerController!.value.position.inSeconds;
      final durSec = _videoPlayerController!.value.duration.inSeconds;
      if (durSec <= 0) return;

      final prefs = await SharedPreferences.getInstance();
      final key = widget.mediaId != null ? 'progress_${widget.mediaId}' : null;
      if (key != null) {
        await prefs.setInt(key, posSec);
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    _saveProgress();
    _controlsTimer?.cancel();
    _progressTimer?.cancel();
    _nextEpisodeCountdownTimer?.cancel();
    _videoPlayerController?.removeListener(_videoListener);
    _videoPlayerController?.dispose();

    SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    try {
      WakelockPlus.disable();
    } catch (_) {}
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_isLandscape) {
      return Scaffold(
        backgroundColor: Colors.black,
        body: _buildVideoView(),
      );
    }

    return Scaffold(
      backgroundColor: const Color(0xFF0F0F14),
      body: SafeArea(
        child: Column(
          children: [
            AspectRatio(
              aspectRatio: 16 / 9,
              child: _buildVideoView(),
            ),
            Expanded(
              child: _isSeries
                  ? PortraitSeriesEpisodesView(
                      title: widget.series?.title ?? 'Episodes',
                      currentEpisode: _currentEpisode,
                      seasonEpisodes: _currentSeasonEpisodes,
                      availableSeasons: _availableSeasons,
                      selectedSeasonNumber: _selectedSeasonNumber,
                      onSeasonChanged: (s) => setState(() => _selectedSeasonNumber = s),
                      onPlayEpisode: _playEpisode,
                    )
                  : PortraitStandaloneMovieInfoView(
                      title: _currentTitle,
                      serverList: _serverList,
                      currentServerIndex: _currentServerIndex,
                      onOpenServers: () => PlayerServerSheet.show(
                        context: context,
                        serverList: _serverList,
                        currentServerIndex: _currentServerIndex,
                        onSelectServer: _switchServer,
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildVideoView() {
    if (_isLoading) {
      return Container(
        color: Colors.black,
        child: const Center(
          child: CircularProgressIndicator(color: Color(0xFFE50914)),
        ),
      );
    }

    if (_hasError) {
      return Container(
        color: Colors.black,
        padding: const EdgeInsets.all(20),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline_rounded, color: Colors.redAccent, size: 44),
              const SizedBox(height: 12),
              Text(
                _errorMessage,
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white70, fontSize: 13),
              ),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFE50914)),
                onPressed: _loadCurrentStream,
                icon: const Icon(Icons.refresh, color: Colors.white, size: 16),
                label: const Text('Retry Stream', style: TextStyle(color: Colors.white)),
              ),
            ],
          ),
        ),
      );
    }

    final controller = _videoPlayerController;
    if (controller == null || !controller.value.isInitialized) {
      return Container(color: Colors.black);
    }

    return GestureDetector(
      onTap: _toggleControls,
      behavior: HitTestBehavior.opaque,
      child: Stack(
        fit: StackFit.expand,
        children: [
          FittedBox(
            fit: _videoFit,
            child: SizedBox(
              width: controller.value.size.width,
              height: controller.value.size.height,
              child: VideoPlayer(controller),
            ),
          ),
          PlayerControlsOverlay(
            isVisible: _showControls,
            isPlaying: controller.value.isPlaying,
            isBuffering: controller.value.isBuffering,
            title: _currentTitle,
            subtitle: _currentEpisode != null
                ? 'Season ${_currentEpisode!.seasonNumber} • Episode ${_currentEpisode!.episodeNumber}'
                : '',
            position: controller.value.position,
            duration: controller.value.duration,
            playbackSpeed: _playbackSpeed,
            videoFit: _videoFit,
            isLandscape: _isLandscape,
            hasEpisodes: _isSeries,
            onTogglePlayPause: _togglePlayPause,
            onSeek: (d) => controller.seekTo(d),
            onSeekBack10: () => _seekRelative(-10),
            onSeekForward10: () => _seekRelative(10),
            onCycleSpeed: _cycleSpeed,
            onToggleFit: _toggleFit,
            onToggleOrientation: _toggleOrientation,
            onOpenServers: () => PlayerServerSheet.show(
              context: context,
              serverList: _serverList,
              currentServerIndex: _currentServerIndex,
              onSelectServer: _switchServer,
            ),
            onOpenEpisodes: () => PlayerEpisodesSheet.show(
              context: context,
              seriesTitle: widget.series?.title ?? 'Episodes',
              allEpisodes: _allEpisodes,
              availableSeasons: _availableSeasons,
              initialSeasonNumber: _selectedSeasonNumber,
              currentEpisode: _currentEpisode,
              onSelectEpisode: _playEpisode,
            ),
            onTogglePip: () {
              try {
                SimplePip().enterPipMode();
              } catch (_) {}
            },
            onBack: () => Navigator.pop(context),
          ),
          if (_showNextEpisodePrompt && _nextEpisode != null)
            PlayerNextEpisodeOverlay(
              countdownSeconds: _nextEpisodeCountdown,
              nextEpisode: _nextEpisode!,
              onPlayNow: () {
                _nextEpisodeCountdownTimer?.cancel();
                _playEpisode(_nextEpisode!);
              },
              onCancel: () {
                _nextEpisodeCountdownTimer?.cancel();
                setState(() => _showNextEpisodePrompt = false);
              },
            ),
        ],
      ),
    );
  }
}
