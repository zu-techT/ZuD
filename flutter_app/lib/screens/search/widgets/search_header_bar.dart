import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';

class SearchHeaderBar extends StatelessWidget {
  final TextEditingController searchController;
  final ValueChanged<String> onChanged;
  final VoidCallback onClear;
  final VoidCallback onOpenFilter;
  final int activeFilterCount;
  final String filterType;
  final String selectedGenre;
  final String selectedYear;
  final double minRating;
  final String selectedQuality;
  final String sortBy;
  final ValueChanged<String> onFilterTypeChanged;
  final VoidCallback onResetFilters;
  final Function(String tagKey) onRemoveTag;

  const SearchHeaderBar({
    super.key,
    required this.searchController,
    required this.onChanged,
    required this.onClear,
    required this.onOpenFilter,
    required this.activeFilterCount,
    required this.filterType,
    required this.selectedGenre,
    required this.selectedYear,
    required this.minRating,
    required this.selectedQuality,
    required this.sortBy,
    required this.onFilterTypeChanged,
    required this.onResetFilters,
    required this.onRemoveTag,
  });

  Widget _buildQuickChip({required String label, required bool isSelected, required VoidCallback onTap}) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryRed : AppTheme.surfaceCard,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: isSelected ? AppTheme.primaryRed : AppTheme.borderColor),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: isSelected ? Colors.white : Colors.white70,
            fontSize: 12,
            fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
          ),
        ),
      ),
    );
  }

  Widget _buildTagBadge(String label, VoidCallback onRemove) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: AppTheme.primaryRed.withOpacity(0.15),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.primaryRed.withOpacity(0.4)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(label, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
          const SizedBox(width: 4),
          GestureDetector(
            onTap: onRemove,
            child: const Icon(Icons.close_rounded, size: 14, color: Colors.white70),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
          child: Row(
            children: [
              Expanded(
                child: Container(
                  height: 48,
                  decoration: BoxDecoration(
                    color: AppTheme.surfaceCard,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: AppTheme.borderColor),
                  ),
                  child: TextField(
                    controller: searchController,
                    onChanged: onChanged,
                    style: const TextStyle(color: Colors.white, fontSize: 14),
                    decoration: InputDecoration(
                      hintText: 'Search titles, actors, genres...',
                      hintStyle: const TextStyle(color: AppTheme.textMuted, fontSize: 13),
                      prefixIcon: const Icon(Icons.search, color: AppTheme.textMuted, size: 20),
                      suffixIcon: searchController.text.isNotEmpty
                          ? IconButton(
                              icon: const Icon(Icons.clear, color: Colors.white54, size: 18),
                              onPressed: onClear,
                            )
                          : null,
                      border: InputBorder.none,
                      contentPadding: const EdgeInsets.symmetric(vertical: 14),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Stack(
                children: [
                  Container(
                    height: 48,
                    width: 48,
                    decoration: BoxDecoration(
                      color: activeFilterCount > 0 ? AppTheme.primaryRed : AppTheme.surfaceCard,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: activeFilterCount > 0 ? AppTheme.primaryRed : AppTheme.borderColor),
                    ),
                    child: IconButton(
                      icon: const Icon(Icons.tune_rounded, color: Colors.white, size: 20),
                      onPressed: onOpenFilter,
                    ),
                  ),
                  if (activeFilterCount > 0)
                    Positioned(
                      top: 4,
                      right: 4,
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
                        child: Text(
                          '$activeFilterCount',
                          style: const TextStyle(color: AppTheme.primaryRed, fontSize: 9, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),

        SizedBox(
          height: 36,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            children: [
              _buildQuickChip(
                label: 'All Titles',
                isSelected: filterType == 'all',
                onTap: () => onFilterTypeChanged('all'),
              ),
              const SizedBox(width: 8),
              _buildQuickChip(
                label: '🎬 Movies',
                isSelected: filterType == 'movie',
                onTap: () => onFilterTypeChanged('movie'),
              ),
              const SizedBox(width: 8),
              _buildQuickChip(
                label: '📺 TV Series',
                isSelected: filterType == 'series',
                onTap: () => onFilterTypeChanged('series'),
              ),
            ],
          ),
        ),

        if (activeFilterCount > 0)
          Container(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
            child: Row(
              children: [
                Expanded(
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        if (selectedGenre != 'all') ...[
                          _buildTagBadge(selectedGenre, () => onRemoveTag('genre')),
                          const SizedBox(width: 6),
                        ],
                        if (selectedYear != 'all') ...[
                          _buildTagBadge(selectedYear, () => onRemoveTag('year')),
                          const SizedBox(width: 6),
                        ],
                        if (minRating > 0) ...[
                          _buildTagBadge('${minRating.toStringAsFixed(1)}+ ★', () => onRemoveTag('rating')),
                          const SizedBox(width: 6),
                        ],
                        if (selectedQuality != 'all') ...[
                          _buildTagBadge(selectedQuality, () => onRemoveTag('quality')),
                          const SizedBox(width: 6),
                        ],
                        if (sortBy != 'trending') ...[
                          _buildTagBadge('Sorted: $sortBy', () => onRemoveTag('sort')),
                          const SizedBox(width: 6),
                        ],
                      ],
                    ),
                  ),
                ),
                TextButton(
                  onPressed: onResetFilters,
                  child: const Text('Reset', style: TextStyle(color: Colors.redAccent, fontSize: 11, fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
