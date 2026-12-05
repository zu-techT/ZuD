import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/movie_provider.dart';
import '../../services/api_service.dart';
import '../../models/movie_model.dart';
import '../../models/series_model.dart';
import 'widgets/search_header_bar.dart';
import 'widgets/search_filter_sheet.dart';
import 'widgets/search_results_grid.dart';
import 'widgets/search_discovery_view.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final TextEditingController _searchController = TextEditingController();
  final ApiService _api = ApiService();
  Timer? _debounce;

  String _filterType = 'all'; // 'all', 'movie', 'series'
  String _selectedGenre = 'all';
  String _selectedYear = 'all';
  double _minRating = 0.0;
  String _selectedQuality = 'all';
  String _sortBy = 'trending'; // 'trending', 'rating', 'newest', 'title'

  bool _isSearching = false;
  List<dynamic> _searchResults = [];

  static const List<String> _defaultGenres = [
    'Action',
    'Adventure',
    'Comedy',
    'Drama',
    'Sci-Fi',
    'Thriller',
    'Horror',
    'Romance',
    'Animation',
    'Fantasy',
    'Documentary',
    'Crime',
  ];

  static const List<String> _yearOptions = [
    'all',
    '2026',
    '2025',
    '2024',
    '2023',
    '2022',
    '2020-2021',
    '2010-2019',
    'pre-2010',
  ];

  @override
  void dispose() {
    _searchController.dispose();
    _debounce?.cancel();
    super.dispose();
  }

  void _onSearchChanged(String query) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () {
      _applyFilters();
    });
    setState(() {});
  }

  void _resetFilters() {
    setState(() {
      _filterType = 'all';
      _selectedGenre = 'all';
      _selectedYear = 'all';
      _minRating = 0.0;
      _selectedQuality = 'all';
      _sortBy = 'trending';
      _searchController.clear();
      _isSearching = false;
      _searchResults = [];
    });
  }

  void _removeTag(String tagKey) {
    setState(() {
      if (tagKey == 'genre') _selectedGenre = 'all';
      if (tagKey == 'year') _selectedYear = 'all';
      if (tagKey == 'rating') _minRating = 0.0;
      if (tagKey == 'quality') _selectedQuality = 'all';
      if (tagKey == 'sort') _sortBy = 'trending';
    });
    _applyFilters();
  }

  int get _activeFilterCount {
    int count = 0;
    if (_filterType != 'all') count++;
    if (_selectedGenre != 'all') count++;
    if (_selectedYear != 'all') count++;
    if (_minRating > 0.0) count++;
    if (_selectedQuality != 'all') count++;
    if (_sortBy != 'trending') count++;
    return count;
  }

  bool get _hasActiveFiltersOrQuery {
    return _searchController.text.trim().isNotEmpty ||
        _filterType != 'all' ||
        _selectedGenre != 'all' ||
        _selectedYear != 'all' ||
        _minRating > 0.0 ||
        _selectedQuality != 'all' ||
        _sortBy != 'trending';
  }

  Future<void> _applyFilters() async {
    final query = _searchController.text.trim();
    if (!_hasActiveFiltersOrQuery) {
      setState(() {
        _isSearching = false;
        _searchResults = [];
      });
      return;
    }

    setState(() => _isSearching = true);

    try {
      List<MovieModel> movies = [];
      List<SeriesModel> series = [];

      final fetchMovies = _filterType == 'all' || _filterType == 'movie';
      final fetchSeries = _filterType == 'all' || _filterType == 'series';

      final futures = <Future>[];

      if (fetchMovies) {
        futures.add(
          _api
              .getMovies(
                search: query.isNotEmpty ? query : null,
                genre: _selectedGenre != 'all' ? _selectedGenre : null,
                year: _selectedYear != 'all' ? _selectedYear : null,
                minRating: _minRating > 0 ? _minRating : null,
                quality: _selectedQuality != 'all' ? _selectedQuality : null,
                sort: _sortBy,
                limit: 40,
              )
              .then((res) => movies = res)
              .catchError((_) => <MovieModel>[]),
        );
      }

      if (fetchSeries) {
        futures.add(
          _api
              .getSeries(
                search: query.isNotEmpty ? query : null,
                genre: _selectedGenre != 'all' ? _selectedGenre : null,
                year: _selectedYear != 'all' ? _selectedYear : null,
                minRating: _minRating > 0 ? _minRating : null,
                sort: _sortBy,
                limit: 40,
              )
              .then((res) => series = res)
              .catchError((_) => <SeriesModel>[]),
        );
      }

      await Future.wait(futures);

      final combined = <dynamic>[...movies, ...series];

      if (_sortBy == 'rating') {
        combined.sort((a, b) => b.rating.compareTo(a.rating));
      } else if (_sortBy == 'title') {
        combined.sort((a, b) => a.title.toLowerCase().compareTo(b.title.toLowerCase()));
      } else if (_sortBy == 'newest') {
        combined.sort((a, b) => (b.releaseYear ?? 0).compareTo(a.releaseYear ?? 0));
      }

      if (mounted) {
        setState(() {
          _searchResults = combined;
          _isSearching = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _isSearching = false);
    }
  }

  void _openFilterBottomSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF161616),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => SearchFilterSheet(
        initialType: _filterType,
        initialGenre: _selectedGenre,
        initialYear: _selectedYear,
        initialRating: _minRating,
        initialQuality: _selectedQuality,
        initialSort: _sortBy,
        defaultGenres: _defaultGenres,
        yearOptions: _yearOptions,
        onApply: ({
          required String filterType,
          required String selectedGenre,
          required String selectedYear,
          required double minRating,
          required String selectedQuality,
          required String sortBy,
        }) {
          setState(() {
            _filterType = filterType;
            _selectedGenre = selectedGenre;
            _selectedYear = selectedYear;
            _minRating = minRating;
            _selectedQuality = selectedQuality;
            _sortBy = sortBy;
          });
          _applyFilters();
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final movieProvider = Provider.of<MovieProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Search & Explore', style: TextStyle(fontWeight: FontWeight.bold)),
      ),
      body: Column(
        children: [
          SearchHeaderBar(
            searchController: _searchController,
            onChanged: _onSearchChanged,
            onClear: () {
              _searchController.clear();
              _applyFilters();
            },
            onOpenFilter: _openFilterBottomSheet,
            activeFilterCount: _activeFilterCount,
            filterType: _filterType,
            selectedGenre: _selectedGenre,
            selectedYear: _selectedYear,
            minRating: _minRating,
            selectedQuality: _selectedQuality,
            sortBy: _sortBy,
            onFilterTypeChanged: (type) {
              setState(() => _filterType = type);
              _applyFilters();
            },
            onResetFilters: _resetFilters,
            onRemoveTag: _removeTag,
          ),
          const SizedBox(height: 8),
          Expanded(
            child: _isSearching
                ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryRed))
                : _hasActiveFiltersOrQuery
                    ? SearchResultsGrid(
                        items: _searchResults,
                        onResetFilters: _resetFilters,
                      )
                    : SearchDiscoveryView(
                        movieProvider: movieProvider,
                        defaultGenres: _defaultGenres,
                        onSelectGenre: (g) {
                          setState(() => _selectedGenre = g);
                          _applyFilters();
                        },
                        onSeeAllTrending: () {
                          setState(() => _sortBy = 'trending');
                          _applyFilters();
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
