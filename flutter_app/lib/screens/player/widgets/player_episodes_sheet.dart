import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../../models/series_model.dart';

class PlayerEpisodesSheet extends StatefulWidget {
  final String seriesTitle;
  final List<EpisodeModel> allEpisodes;
  final List<int> availableSeasons;
  final int initialSeasonNumber;
  final EpisodeModel? currentEpisode;
  final ValueChanged<EpisodeModel> onSelectEpisode;

  const PlayerEpisodesSheet({
    super.key,
    required this.seriesTitle,
    required this.allEpisodes,
    required this.availableSeasons,
    required this.initialSeasonNumber,
    required this.currentEpisode,
    required this.onSelectEpisode,
  });

  static void show({
    required BuildContext context,
    required String seriesTitle,
    required List<EpisodeModel> allEpisodes,
    required List<int> availableSeasons,
    required int initialSeasonNumber,
    required EpisodeModel? currentEpisode,
    required ValueChanged<EpisodeModel> onSelectEpisode,
  }) {
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF14141E),
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => PlayerEpisodesSheet(
        seriesTitle: seriesTitle,
        allEpisodes: allEpisodes,
        availableSeasons: availableSeasons,
        initialSeasonNumber: initialSeasonNumber,
        currentEpisode: currentEpisode,
        onSelectEpisode: onSelectEpisode,
      ),
    );
  }

  @override
  State<PlayerEpisodesSheet> createState() => _PlayerEpisodesSheetState();
}

class _PlayerEpisodesSheetState extends State<PlayerEpisodesSheet> {
  late int _selectedSeason;

  @override
  void initState() {
    super.initState();
    _selectedSeason = widget.initialSeasonNumber;
  }

  @override
  Widget build(BuildContext context) {
    final seasonEpisodes = widget.allEpisodes.where((e) => e.seasonNumber == _selectedSeason).toList();

    return Container(
      height: MediaQuery.of(context).size.height * 0.75,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(Icons.video_library_rounded, color: Color(0xFFE50914), size: 22),
                  const SizedBox(width: 8),
                  Text(
                    widget.seriesTitle,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                ],
              ),
              IconButton(
                icon: const Icon(Icons.close_rounded, color: Colors.white70),
                onPressed: () => Navigator.pop(context),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (widget.availableSeasons.length > 1)
            SizedBox(
              height: 38,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: widget.availableSeasons.length,
                itemBuilder: (ctx, idx) {
                  final sNum = widget.availableSeasons[idx];
                  final isSelected = sNum == _selectedSeason;
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text('Season $sNum'),
                      selected: isSelected,
                      selectedColor: const Color(0xFFE50914),
                      backgroundColor: Colors.white10,
                      labelStyle: TextStyle(
                        color: isSelected ? Colors.white : Colors.white70,
                        fontWeight: FontWeight.bold,
                        fontSize: 13,
                      ),
                      onSelected: (selected) {
                        if (selected) {
                          setState(() => _selectedSeason = sNum);
                        }
                      },
                    ),
                  );
                },
              ),
            ),
          const SizedBox(height: 12),
          Expanded(
            child: ListView.builder(
              itemCount: seasonEpisodes.length,
              itemBuilder: (ctx, idx) {
                final ep = seasonEpisodes[idx];
                final isCurrent = widget.currentEpisode?.id == ep.id;
                return Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  decoration: BoxDecoration(
                    color: isCurrent ? const Color(0xFFE50914).withOpacity(0.18) : Colors.white.withOpacity(0.04),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: isCurrent ? const Color(0xFFE50914) : Colors.white.withOpacity(0.08),
                      width: isCurrent ? 1.5 : 1,
                    ),
                  ),
                  child: ListTile(
                    contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    leading: ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          ep.thumbnailUrl != null && ep.thumbnailUrl!.isNotEmpty
                              ? CachedNetworkImage(
                                  imageUrl: ep.thumbnailUrl!,
                                  width: 76,
                                  height: 48,
                                  fit: BoxFit.cover,
                                )
                              : Container(
                                  width: 76,
                                  height: 48,
                                  color: Colors.white12,
                                  child: const Icon(Icons.tv_rounded, color: Colors.white38),
                                ),
                          if (isCurrent)
                            Container(
                              width: 76,
                              height: 48,
                              color: Colors.black45,
                              child: const Icon(Icons.equalizer_rounded, color: Color(0xFFE50914), size: 24),
                            ),
                        ],
                      ),
                    ),
                    title: Text(
                      'Ep ${ep.episodeNumber}: ${ep.title}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: isCurrent ? const Color(0xFFE50914) : Colors.white,
                        fontWeight: FontWeight.bold,
                        fontSize: 13,
                      ),
                    ),
                    subtitle: Text(
                      ep.duration > 0 ? '${ep.duration} min' : 'HD Video',
                      style: const TextStyle(fontSize: 11, color: Colors.white38),
                    ),
                    trailing: isCurrent
                        ? const Text('PLAYING', style: TextStyle(color: Color(0xFFE50914), fontSize: 10, fontWeight: FontWeight.bold))
                        : const Icon(Icons.play_arrow_rounded, color: Colors.white54),
                    onTap: () {
                      Navigator.pop(context);
                      widget.onSelectEpisode(ep);
                    },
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
