import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';

class SearchFilterSheet extends StatefulWidget {
  final String initialType;
  final String initialGenre;
  final String initialYear;
  final double initialRating;
  final String initialQuality;
  final String initialSort;
  final List<String> defaultGenres;
  final List<String> yearOptions;
  final Function({
    required String filterType,
    required String selectedGenre,
    required String selectedYear,
    required double minRating,
    required String selectedQuality,
    required String sortBy,
  }) onApply;

  const SearchFilterSheet({
    super.key,
    required this.initialType,
    required this.initialGenre,
    required this.initialYear,
    required this.initialRating,
    required this.initialQuality,
    required this.initialSort,
    required this.defaultGenres,
    required this.yearOptions,
    required this.onApply,
  });

  @override
  State<SearchFilterSheet> createState() => _SearchFilterSheetState();
}

class _SearchFilterSheetState extends State<SearchFilterSheet> {
  late String _tempType;
  late String _tempGenre;
  late String _tempYear;
  late double _tempRating;
  late String _tempQuality;
  late String _tempSort;

  @override
  void initState() {
    super.initState();
    _tempType = widget.initialType;
    _tempGenre = widget.initialGenre;
    _tempYear = widget.initialYear;
    _tempRating = widget.initialRating;
    _tempQuality = widget.initialQuality;
    _tempSort = widget.initialSort;
  }

  Widget _buildSectionTitle(String title) {
    return Text(
      title,
      style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.bold, letterSpacing: 0.3),
    );
  }

  Widget _buildSegmentButton(String label, bool isSelected, VoidCallback onTap) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: isSelected ? AppTheme.primaryRed : Colors.white.withOpacity(0.06),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: isSelected ? AppTheme.primaryRed : Colors.white10,
            ),
          ),
          child: Center(
            child: Text(
              label,
              style: TextStyle(
                color: isSelected ? Colors.white : Colors.white70,
                fontSize: 12,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildChoiceChip(String label, bool isSelected, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryRed : Colors.white.withOpacity(0.06),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: isSelected ? AppTheme.primaryRed : Colors.white12,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: isSelected ? Colors.white : Colors.white70,
            fontSize: 12,
            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
          ),
        ),
      ),
    );
  }

  Widget _buildRatingButton(String label, bool isSelected, VoidCallback onTap) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: isSelected ? const Color(0xFFE50914) : Colors.white.withOpacity(0.06),
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: isSelected ? AppTheme.primaryRed : Colors.white10),
          ),
          child: Center(
            child: Text(
              label,
              style: TextStyle(
                color: isSelected ? Colors.white : Colors.white70,
                fontSize: 11,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return DraggableScrollableSheet(
      initialChildSize: 0.82,
      maxChildSize: 0.94,
      minChildSize: 0.5,
      expand: false,
      builder: (_, scrollController) {
        return Column(
          children: [
            Container(
              margin: const EdgeInsets.only(top: 10, bottom: 6),
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.white24,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.tune_rounded, color: AppTheme.primaryRed, size: 22),
                      SizedBox(width: 8),
                      Text(
                        'Filter & Discover',
                        style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                  TextButton(
                    onPressed: () {
                      setState(() {
                        _tempType = 'all';
                        _tempGenre = 'all';
                        _tempYear = 'all';
                        _tempRating = 0.0;
                        _tempQuality = 'all';
                        _tempSort = 'trending';
                      });
                    },
                    child: const Text('Reset All', style: TextStyle(color: Colors.white70, fontSize: 13)),
                  ),
                ],
              ),
            ),
            const Divider(color: Colors.white10, height: 1),
            Expanded(
              child: ListView(
                controller: scrollController,
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                children: [
                  _buildSectionTitle('Content Type'),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      _buildSegmentButton('All Content', _tempType == 'all', () {
                        setState(() => _tempType = 'all');
                      }),
                      const SizedBox(width: 8),
                      _buildSegmentButton('🎬 Movies Only', _tempType == 'movie', () {
                        setState(() => _tempType = 'movie');
                      }),
                      const SizedBox(width: 8),
                      _buildSegmentButton('📺 TV Shows Only', _tempType == 'series', () {
                        setState(() => _tempType = 'series');
                      }),
                    ],
                  ),
                  const SizedBox(height: 20),

                  _buildSectionTitle('Category / Genre'),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _buildChoiceChip('All Genres', _tempGenre == 'all', () {
                        setState(() => _tempGenre = 'all');
                      }),
                      ...widget.defaultGenres.map((g) {
                        final isSel = _tempGenre.toLowerCase() == g.toLowerCase();
                        return _buildChoiceChip(g, isSel, () {
                          setState(() => _tempGenre = isSel ? 'all' : g);
                        });
                      }),
                    ],
                  ),
                  const SizedBox(height: 20),

                  _buildSectionTitle('Release Year'),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: widget.yearOptions.map((y) {
                      final label = y == 'all' ? 'All Years' : y;
                      final isSel = _tempYear == y;
                      return _buildChoiceChip(label, isSel, () {
                        setState(() => _tempYear = isSel ? 'all' : y);
                      });
                    }).toList(),
                  ),
                  const SizedBox(height: 20),

                  _buildSectionTitle('Minimum Rating'),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      _buildRatingButton('Any Rating', _tempRating == 0.0, () {
                        setState(() => _tempRating = 0.0);
                      }),
                      const SizedBox(width: 8),
                      _buildRatingButton('6.0+ Good', _tempRating == 6.0, () {
                        setState(() => _tempRating = 6.0);
                      }),
                      const SizedBox(width: 8),
                      _buildRatingButton('7.0+ Great', _tempRating == 7.0, () {
                        setState(() => _tempRating = 7.0);
                      }),
                      const SizedBox(width: 8),
                      _buildRatingButton('8.0+ Top', _tempRating == 8.0, () {
                        setState(() => _tempRating = 8.0);
                      }),
                    ],
                  ),
                  const SizedBox(height: 20),

                  _buildSectionTitle('Streaming Quality'),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: ['all', '4K UHD', '1080p FHD', '720p HD'].map((q) {
                      final label = q == 'all' ? 'All Qualities' : q;
                      final isSel = _tempQuality == q;
                      return _buildChoiceChip(label, isSel, () {
                        setState(() => _tempQuality = isSel ? 'all' : q);
                      });
                    }).toList(),
                  ),
                  const SizedBox(height: 20),

                  _buildSectionTitle('Sort Results By'),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _buildChoiceChip('🔥 Most Popular / Trending', _tempSort == 'trending', () {
                        setState(() => _tempSort = 'trending');
                      }),
                      _buildChoiceChip('⭐ Highest IMDb Rating', _tempSort == 'rating', () {
                        setState(() => _tempSort = 'rating');
                      }),
                      _buildChoiceChip('📅 Newest Release Year', _tempSort == 'newest', () {
                        setState(() => _tempSort = 'newest');
                      }),
                      _buildChoiceChip('🔤 Title (A to Z)', _tempSort == 'title', () {
                        setState(() => _tempSort = 'title');
                      }),
                    ],
                  ),
                  const SizedBox(height: 30),
                ],
              ),
            ),

            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
              child: SizedBox(
                width: double.infinity,
                height: 50,
                child: ElevatedButton(
                  onPressed: () {
                    widget.onApply(
                      filterType: _tempType,
                      selectedGenre: _tempGenre,
                      selectedYear: _tempYear,
                      minRating: _tempRating,
                      selectedQuality: _tempQuality,
                      sortBy: _tempSort,
                    );
                    Navigator.pop(context);
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.primaryRed,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    elevation: 4,
                  ),
                  child: const Text(
                    'Apply Filters',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
