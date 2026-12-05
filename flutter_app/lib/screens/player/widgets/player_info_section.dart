import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../../models/series_model.dart';
import 'player_server_sheet.dart';

class PortraitSeriesEpisodesView extends StatelessWidget {
  final String title;
  final EpisodeModel? currentEpisode;
  final List<EpisodeModel> seasonEpisodes;
  final List<int> availableSeasons;
  final int selectedSeasonNumber;
  final ValueChanged<int> onSeasonChanged;
  final ValueChanged<EpisodeModel> onPlayEpisode;

  const PortraitSeriesEpisodesView({
    super.key,
    required this.title,
    required this.currentEpisode,
    required this.seasonEpisodes,
    required this.availableSeasons,
    required this.selectedSeasonNumber,
    required this.onSeasonChanged,
    required this.onPlayEpisode,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      color: const Color(0xFF0F0F14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        currentEpisode != null
                            ? 'Playing: S${currentEpisode!.seasonNumber}:E${currentEpisode!.episodeNumber} - ${currentEpisode!.title}'
                            : '${seasonEpisodes.length} Episodes',
                        style: const TextStyle(color: Color(0xFFE50914), fontSize: 12, fontWeight: FontWeight.w600),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                if (availableSeasons.length > 1)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.08),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: Colors.white12),
                    ),
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<int>(
                        value: selectedSeasonNumber,
                        dropdownColor: const Color(0xFF1E1E28),
                        icon: const Icon(Icons.arrow_drop_down, color: Color(0xFFE50914)),
                        isDense: true,
                        style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                        items: availableSeasons.map((sNum) {
                          return DropdownMenuItem<int>(
                            value: sNum,
                            child: Text('Season $sNum'),
                          );
                        }).toList(),
                        onChanged: (val) {
                          if (val != null) onSeasonChanged(val);
                        },
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const Divider(color: Colors.white10, height: 1),
          Expanded(
            child: seasonEpisodes.isEmpty
                ? const Center(
                    child: Text(
                      'No episodes available in this season.',
                      style: TextStyle(color: Colors.white54, fontSize: 13),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(14),
                    itemCount: seasonEpisodes.length,
                    itemBuilder: (context, index) {
                      final ep = seasonEpisodes[index];
                      final isCurrent = currentEpisode?.id == ep.id;

                      return Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        decoration: BoxDecoration(
                          color: isCurrent ? const Color(0xFFE50914).withOpacity(0.15) : const Color(0xFF181822),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: isCurrent ? const Color(0xFFE50914) : Colors.white.withOpacity(0.07),
                            width: isCurrent ? 1.5 : 1,
                          ),
                        ),
                        child: Material(
                          color: Colors.transparent,
                          child: InkWell(
                            borderRadius: BorderRadius.circular(12),
                            onTap: () => onPlayEpisode(ep),
                            child: Padding(
                              padding: const EdgeInsets.all(10),
                              child: Row(
                                children: [
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(8),
                                    child: Stack(
                                      alignment: Alignment.center,
                                      children: [
                                        ep.thumbnailUrl != null && ep.thumbnailUrl!.isNotEmpty
                                            ? CachedNetworkImage(
                                                imageUrl: ep.thumbnailUrl!,
                                                width: 88,
                                                height: 56,
                                                fit: BoxFit.cover,
                                              )
                                            : Container(
                                                width: 88,
                                                height: 56,
                                                color: Colors.white12,
                                                child: const Icon(Icons.tv_rounded, color: Colors.white30),
                                              ),
                                        if (isCurrent)
                                          Container(
                                            width: 88,
                                            height: 56,
                                            color: Colors.black45,
                                            child: const Icon(
                                              Icons.play_circle_fill,
                                              color: Color(0xFFE50914),
                                              size: 30,
                                            ),
                                          ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          'E${ep.episodeNumber}: ${ep.title}',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            color: isCurrent ? Colors.white : Colors.white.withOpacity(0.9),
                                            fontSize: 14,
                                            fontWeight: isCurrent ? FontWeight.bold : FontWeight.w600,
                                          ),
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          '${ep.duration} mins',
                                          style: const TextStyle(color: Colors.white38, fontSize: 12),
                                        ),
                                      ],
                                    ),
                                  ),
                                  if (isCurrent)
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFFE50914),
                                        borderRadius: BorderRadius.circular(6),
                                      ),
                                      child: const Text(
                                        'PLAYING',
                                        style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold),
                                      ),
                                    )
                                  else
                                    const Icon(Icons.play_circle_outline_rounded, color: Colors.white54, size: 26),
                                ],
                              ),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

class PortraitStandaloneMovieInfoView extends StatelessWidget {
  final String title;
  final List<StreamingServerItem> serverList;
  final int currentServerIndex;
  final VoidCallback onOpenServers;

  const PortraitStandaloneMovieInfoView({
    super.key,
    required this.title,
    required this.serverList,
    required this.currentServerIndex,
    required this.onOpenServers,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      color: const Color(0xFF0F0F14),
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFFE50914).withOpacity(0.18),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(color: const Color(0xFFE50914).withOpacity(0.4)),
                ),
                child: const Text('4K UHD', style: TextStyle(color: Color(0xFFE50914), fontSize: 11, fontWeight: FontWeight.bold)),
              ),
              const SizedBox(width: 8),
              if (serverList.length > 1)
                GestureDetector(
                  onTap: onOpenServers,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.08),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      'Server ${currentServerIndex + 1} of ${serverList.length}',
                      style: const TextStyle(color: Colors.white70, fontSize: 11),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 20),
          const Text(
            'Rotate your phone or tap the Fullscreen button for the ultimate cinematic experience.',
            style: TextStyle(color: Colors.white54, fontSize: 13, height: 1.4),
          ),
        ],
      ),
    );
  }
}
