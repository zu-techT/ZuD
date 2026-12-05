import 'package:flutter/material.dart';

class AppTheme {
  // Dramora Electric Sapphire, Cyan & VIP Gold Palette
  static const Color primaryPulse = Color(0xFF0EA5E9);
  static const Color primaryRed = Color(0xFF0EA5E9); // Primary Electric Sapphire accent
  static const Color secondaryPulse = Color(0xFF0284C7); // Secondary Sapphire accent
  static const Color accentPulse = Color(0xFFF59E0B); // VIP Gold
  static const Color accentCyan = Color(0xFF38BDF8); // Electric Cyan highlight
  static const Color deepSapphire = Color(0xFF2563EB); // Deep Sapphire accent
  static const Color vipCardTint = Color(0xFF0F223D); // Midnight Sapphire VIP card tint
  static const Color darkBackground = Color(0xFF060913); // Deep Midnight Surface
  static const Color surfaceCard = Color(0xFF0D1322);
  static const Color cardDark = Color(0xFF0D1322);
  static const Color cardHover = Color(0xFF131B2E);
  static const Color accentGold = Color(0xFFF59E0B);
  static const Color emerald = Color(0xFF10B981);
  static const Color emeraldAccent = Color(0xFF34D399);
  static const Color textWhite = Colors.white;
  static const Color textMuted = Color(0xFF94A3B8);
  static const Color borderColor = Color(0x1AFFFFFF);

  static ThemeData get darkTheme {
    return ThemeData(
      brightness: Brightness.dark,
      scaffoldBackgroundColor: darkBackground,
      primaryColor: primaryPulse,
      colorScheme: const ColorScheme.dark(
        primary: primaryPulse,
        secondary: secondaryPulse,
        surface: surfaceCard,
      ),
      textTheme: ThemeData.dark().textTheme,
      appBarTheme: const AppBarTheme(
        backgroundColor: darkBackground,
        elevation: 0,
        centerTitle: false,
      ),
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        backgroundColor: surfaceCard,
        selectedItemColor: primaryPulse,
        unselectedItemColor: textMuted,
        type: BottomNavigationBarType.fixed,
        elevation: 10,
      ),
    );
  }
}
