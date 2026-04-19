import 'package:flutter/material.dart';

/// Mirrors `frontend/src/index.css` `:root` variables.
abstract final class AppColors {
  static const Color primary = Color(0xFFC0392B);
  static const Color primaryDark = Color(0xFF922B21);
  static const Color primaryLight = Color(0xFFE74C3C);
  static const Color secondary = Color(0xFF1A1A2E);
  static const Color secondaryLight = Color(0xFF16213E);
  static const Color accent = Color(0xFFF39C12);
  static const Color success = Color(0xFF27AE60);
  static const Color warning = Color(0xFFF39C12);
  static const Color danger = Color(0xFFE74C3C);
  static const Color bg = Color(0xFF0F0F23);
  static const Color bgCard = Color(0xFF1A1A2E);
  static const Color bgInput = Color(0xFF16213E);
  static const Color text = Color(0xFFFFFFFF);
  static const Color textMuted = Color(0xFF8892B0);
  static const Color textLight = Color(0xFFCCD6F6);
  static const Color border = Color(0xFF2D3561);
  static const Color borderLight = Color(0x14FFFFFF);
  static const double radius = 12;
  static const double radiusSm = 8;
  static const double footerHeight = 70;
}
