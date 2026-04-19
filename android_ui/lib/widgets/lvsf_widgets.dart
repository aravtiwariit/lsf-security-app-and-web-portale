import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../theme/app_colors.dart';

class LvsfSectionTitle extends StatelessWidget {
  const LvsfSectionTitle({
    super.key,
    required this.emoji,
    required this.highlight,
    required this.rest,
  });

  final String emoji;
  final String highlight;
  final String rest;

  @override
  Widget build(BuildContext context) {
    return RichText(
      text: TextSpan(
        style: GoogleFonts.rajdhani(
          fontSize: 22,
          fontWeight: FontWeight.w700,
          letterSpacing: 1,
          color: AppColors.text,
        ),
        children: [
          TextSpan(text: '$emoji '),
          TextSpan(
            text: highlight,
            style: const TextStyle(color: AppColors.primary),
          ),
          TextSpan(text: rest),
        ],
      ),
    );
  }
}

class LvsfBadge extends StatelessWidget {
  const LvsfBadge({super.key, required this.role, this.label});

  /// If null, [role] string is shown (slug). Prefer human label from web.
  final String? label;

  final String role;

  @override
  Widget build(BuildContext context) {
    final isAdmin = role == 'admin';
    final isEmployee = role == 'employee';
    final bg = isAdmin
        ? const Color(0x33C0392B)
        : isEmployee
            ? const Color(0x3327AE60)
            : const Color(0x33F39C12);
    final border = isAdmin
        ? const Color(0x4DC0392B)
        : isEmployee
            ? const Color(0x4D27AE60)
            : const Color(0x4DF39C12);
    final fg = isAdmin
        ? AppColors.primaryLight
        : isEmployee
            ? AppColors.success
            : AppColors.accent;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: border),
      ),
      child: Text(
        label ?? role.replaceAll('_', ' '),
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: fg,
        ),
      ),
    );
  }
}

class LvsfCard extends StatelessWidget {
  const LvsfCard({super.key, required this.child, this.padding});

  final Widget child;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: padding ?? const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.bgCard,
        borderRadius: BorderRadius.circular(AppColors.radius),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: const [
          BoxShadow(
            color: Color(0x4D000000),
            blurRadius: 20,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: child,
    );
  }
}

class LvsfSpinner extends StatelessWidget {
  const LvsfSpinner({super.key, this.size = 40});

  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: const CircularProgressIndicator(
        strokeWidth: 3,
        color: AppColors.primary,
      ),
    );
  }
}

/// Primary gradient button matching `.btn-primary`
class LvsfPrimaryButton extends StatelessWidget {
  const LvsfPrimaryButton({
    super.key,
    required this.label,
    this.onPressed,
    this.fullWidth = false,
    this.icon,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool fullWidth;
  final Widget? icon;

  @override
  Widget build(BuildContext context) {
    final child = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (icon != null) ...[icon!, const SizedBox(width: 8)],
        Text(label),
      ],
    );
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [AppColors.primary, AppColors.primaryDark],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(AppColors.radiusSm),
        boxShadow: onPressed == null
            ? null
            : [
                BoxShadow(
                  color: AppColors.primary.withValues(alpha: 0.35),
                  blurRadius: 12,
                  offset: const Offset(0, 4),
                ),
              ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onPressed,
          borderRadius: BorderRadius.circular(AppColors.radiusSm),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            child: DefaultTextStyle.merge(
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w600,
                fontSize: 14,
              ),
              child: fullWidth
                  ? SizedBox(
                      width: double.infinity,
                      child: Center(child: child),
                    )
                  : child,
            ),
          ),
        ),
      ),
    );
  }
}

class LvsfSecondaryButton extends StatelessWidget {
  const LvsfSecondaryButton({
    super.key,
    required this.label,
    this.onPressed,
    this.small = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool small;

  @override
  Widget build(BuildContext context) {
    return OutlinedButton(
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        padding: EdgeInsets.symmetric(
          horizontal: small ? 16 : 24,
          vertical: small ? 8 : 12,
        ),
      ),
      child: Text(label),
    );
  }
}
