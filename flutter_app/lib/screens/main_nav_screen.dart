import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme/app_theme.dart';
import '../providers/language_provider.dart';
import '../providers/movie_provider.dart';
import 'home/home_screen.dart';
import 'search/search_screen.dart';
import 'profile/profile_screen.dart';
import 'player/shorts_grid_screen.dart';

class MainNavScreen extends StatefulWidget {
  const MainNavScreen({super.key});

  @override
  State<MainNavScreen> createState() => _MainNavScreenState();
}

class _MainNavScreenState extends State<MainNavScreen> {
  int _currentIndex = 0;

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);
    final movieProvider = Provider.of<MovieProvider>(context);

    final screens = <Widget>[
      HomeScreen(key: ValueKey('home_${lang.currentLanguageCode}')),
      SearchScreen(key: ValueKey('search_${lang.currentLanguageCode}')),
    ];
    final navItems = <Map<String, dynamic>>[
      {'icon': Icons.home_rounded, 'label': lang.t('home', 'Home')},
      {'icon': Icons.search_rounded, 'label': lang.t('explore', 'Explore')},
    ];

    if (movieProvider.isShortDramasEnabled) {
      screens.add(ShortsGridScreen(key: ValueKey('shorts_${lang.currentLanguageCode}')));
      navItems.add({'icon': Icons.movie_filter_rounded, 'label': lang.t('shorts', 'Shorts')});
    }

    screens.add(ProfileScreen(key: ValueKey('profile_${lang.currentLanguageCode}')));
    navItems.add({'icon': Icons.person_rounded, 'label': lang.t('profile', 'Profile')});

    if (_currentIndex >= screens.length) {
      _currentIndex = 0;
    }

    return Scaffold(
      extendBody: true,
      body: IndexedStack(
        index: _currentIndex,
        children: screens,
      ),
      bottomNavigationBar: _buildModernNavBar(navItems),
    );
  }

  Widget _buildModernNavBar(List<Map<String, dynamic>> navItems) {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.darkBackground.withOpacity(0.96),
        border: Border(
          top: BorderSide(
            color: Colors.white.withOpacity(0.08),
            width: 1,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.5),
            blurRadius: 20,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Container(
          height: 64,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: List.generate(navItems.length, (index) {
              return _buildNavItem(
                index: index,
                icon: navItems[index]['icon'],
                label: navItems[index]['label'],
              );
            }),
          ),
        ),
      ),
    );
  }

  Widget _buildNavItem({
    required int index,
    required IconData icon,
    required String label,
  }) {
    final isSelected = _currentIndex == index;

    return Expanded(
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () {
          setState(() {
            _currentIndex = index;
          });
        },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeInOut,
          padding: const EdgeInsets.symmetric(vertical: 4),
          decoration: BoxDecoration(
            color: isSelected ? AppTheme.primaryRed.withOpacity(0.12) : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: isSelected ? 24 : 22,
                color: isSelected ? AppTheme.primaryRed : AppTheme.textMuted,
              ),
              const SizedBox(height: 3),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: isSelected ? Colors.white : AppTheme.textMuted,
                  fontSize: 11,
                  fontWeight: isSelected ? FontWeight.w800 : FontWeight.w500,
                  letterSpacing: isSelected ? 0.1 : 0,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
