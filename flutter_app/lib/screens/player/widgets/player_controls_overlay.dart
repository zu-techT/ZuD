import 'package:flutter/material.dart';

class PlayerControlsOverlay extends StatelessWidget {
  final bool isVisible;
  final bool isPlaying;
  final bool isBuffering;
  final String title;
  final String subtitle;
  final Duration position;
  final Duration duration;
  final double playbackSpeed;
  final BoxFit videoFit;
  final bool isLandscape;
  final bool hasEpisodes;
  final VoidCallback onTogglePlayPause;
  final Function(Duration) onSeek;
  final VoidCallback onSeekBack10;
  final VoidCallback onSeekForward10;
  final VoidCallback onCycleSpeed;
  final VoidCallback onToggleFit;
  final VoidCallback onToggleOrientation;
  final VoidCallback onOpenServers;
  final VoidCallback onOpenEpisodes;
  final VoidCallback onTogglePip;
  final VoidCallback onBack;

  const PlayerControlsOverlay({
    super.key,
    required this.isVisible,
    required this.isPlaying,
    required this.isBuffering,
    required this.title,
    required this.subtitle,
    required this.position,
    required this.duration,
    required this.playbackSpeed,
    required this.videoFit,
    required this.isLandscape,
    required this.hasEpisodes,
    required this.onTogglePlayPause,
    required this.onSeek,
    required this.onSeekBack10,
    required this.onSeekForward10,
    required this.onCycleSpeed,
    required this.onToggleFit,
    required this.onToggleOrientation,
    required this.onOpenServers,
    required this.onOpenEpisodes,
    required this.onTogglePip,
    required this.onBack,
  });

  String _formatDuration(Duration d) {
    final minutes = d.inMinutes.remainder(60).toString().padLeft(2, '0');
    final seconds = d.inSeconds.remainder(60).toString().padLeft(2, '0');
    if (d.inHours > 0) {
      return '${d.inHours}:$minutes:$seconds';
    }
    return '$minutes:$seconds';
  }

  @override
  Widget build(BuildContext context) {
    if (!isVisible) return const SizedBox.shrink();

    return AnimatedOpacity(
      opacity: isVisible ? 1.0 : 0.0,
      duration: const Duration(milliseconds: 250),
      child: Container(
        color: Colors.black45,
        child: SafeArea(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [

              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 20),
                      onPressed: onBack,
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                          if (subtitle.isNotEmpty)
                            Text(
                              subtitle,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(color: Colors.white70, fontSize: 11),
                            ),
                        ],
                      ),
                    ),

                    IconButton(
                      icon: const Icon(Icons.dns_rounded, color: Colors.white, size: 20),
                      tooltip: 'Servers',
                      onPressed: onOpenServers,
                    ),
                    GestureDetector(
                      onTap: onCycleSpeed,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        decoration: BoxDecoration(
                          color: Colors.white12,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.white24),
                        ),
                        child: Text(
                          '${playbackSpeed}x',
                          style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                    IconButton(
                      icon: Icon(
                        videoFit == BoxFit.cover ? Icons.fullscreen_exit_rounded : Icons.aspect_ratio_rounded,
                        color: Colors.white,
                        size: 20,
                      ),
                      tooltip: videoFit == BoxFit.cover ? 'Original Aspect' : 'Fit to Screen',
                      onPressed: onToggleFit,
                    ),
                    IconButton(
                      icon: const Icon(Icons.picture_in_picture_alt_rounded, color: Colors.white, size: 20),
                      tooltip: 'Picture in Picture',
                      onPressed: onTogglePip,
                    ),
                  ],
                ),
              ),

              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  IconButton(
                    iconSize: 40,
                    icon: const Icon(Icons.replay_10_rounded, color: Colors.white),
                    onPressed: onSeekBack10,
                  ),
                  const SizedBox(width: 24),
                  if (isBuffering)
                    const SizedBox(
                      width: 52,
                      height: 52,
                      child: CircularProgressIndicator(color: Color(0xFFE50914), strokeWidth: 3),
                    )
                  else
                    IconButton(
                      iconSize: 56,
                      icon: Icon(
                        isPlaying ? Icons.pause_circle_filled_rounded : Icons.play_circle_filled_rounded,
                        color: const Color(0xFFE50914),
                      ),
                      onPressed: onTogglePlayPause,
                    ),
                  const SizedBox(width: 24),
                  IconButton(
                    iconSize: 40,
                    icon: const Icon(Icons.forward_10_rounded, color: Colors.white),
                    onPressed: onSeekForward10,
                  ),
                ],
              ),

              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SliderTheme(
                      data: SliderTheme.of(context).copyWith(
                        trackHeight: 3,
                        thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 6),
                        overlayShape: const RoundSliderOverlayShape(overlayRadius: 12),
                        activeTrackColor: const Color(0xFFE50914),
                        inactiveTrackColor: Colors.white24,
                        thumbColor: const Color(0xFFE50914),
                      ),
                      child: Slider(
                        min: 0,
                        max: duration.inMilliseconds > 0 ? duration.inMilliseconds.toDouble() : 1.0,
                        value: position.inMilliseconds.toDouble().clamp(
                              0.0,
                              duration.inMilliseconds > 0 ? duration.inMilliseconds.toDouble() : 1.0,
                            ),
                        onChanged: (val) {
                          onSeek(Duration(milliseconds: val.toInt()));
                        },
                      ),
                    ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '${_formatDuration(position)} / ${_formatDuration(duration)}',
                          style: const TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.w500),
                        ),
                        Row(
                          children: [
                            if (hasEpisodes)
                              TextButton.icon(
                                style: TextButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(horizontal: 8),
                                  foregroundColor: Colors.white,
                                ),
                                onPressed: onOpenEpisodes,
                                icon: const Icon(Icons.video_library_rounded, size: 16, color: Color(0xFFE50914)),
                                label: const Text('Episodes', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                              ),
                            IconButton(
                              icon: Icon(
                                isLandscape ? Icons.fullscreen_exit_rounded : Icons.fullscreen_rounded,
                                color: Colors.white,
                                size: 22,
                              ),
                              onPressed: onToggleOrientation,
                            ),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
