import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../services/auth_notifier.dart';
import '../theme/app_colors.dart';

class LvsfAppShell extends StatelessWidget {
  const LvsfAppShell({super.key, required this.child});

  final Widget child;

  static String _roleLabel(String? role) {
    switch (role) {
      case 'admin':
        return 'Administrator';
      case 'manager':
        return 'Manager';
      case 'rounder_supervisor':
        return 'Rounder Supervisor';
      case 'employee':
        return 'Employee';
      default:
        return role ?? '';
    }
  }

  @override
  Widget build(BuildContext context) {
    final path = GoRouterState.of(context).uri.path;
    final auth = context.watch<AuthNotifier>();
    final user = auth.user;
    final name = user?['name'] as String? ?? '';
    final role = user?['role'] as String? ?? '';
    final photo = user?['profilePhoto'] as String?;

    final isAdmin = auth.isAdmin;
    int navIndex = 0;
    // Messages route: same entry as web — only from Feed top-right; highlight Feed in nav.
    if (path.startsWith('/feed') || path.startsWith('/messages')) navIndex = 1;
    if (isAdmin) {
      if (path.startsWith('/admin/notifications')) navIndex = 2;
      if (path.startsWith('/profile')) navIndex = 3;
    } else {
      if (path.startsWith('/profile')) navIndex = 2;
    }

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: Column(
        children: [
          _Header(
            name: name,
            roleLabel: _roleLabel(role),
            profilePhoto: photo,
          ),
          Expanded(child: child),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        height: AppColors.footerHeight,
        selectedIndex: navIndex,
        onDestinationSelected: (i) {
          if (isAdmin) {
            switch (i) {
              case 0:
                context.go('/home');
                break;
              case 1:
                context.go('/feed');
                break;
              case 2:
                context.go('/admin/notifications');
                break;
              case 3:
                context.go('/profile');
                break;
            }
          } else {
            switch (i) {
              case 0:
                context.go('/home');
                break;
              case 1:
                context.go('/feed');
                break;
              case 2:
                context.go('/profile');
                break;
            }
          }
        },
        destinations: [
          const NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'HOME',
          ),
          const NavigationDestination(
            icon: Icon(Icons.dynamic_feed_outlined),
            selectedIcon: Icon(Icons.dynamic_feed),
            label: 'FEED',
          ),
          if (isAdmin)
            const NavigationDestination(
              icon: Icon(Icons.notifications_outlined),
              selectedIcon: Icon(Icons.notifications),
              label: 'ALERTS',
            ),
          const NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'PROFILE',
          ),
        ],
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({
    required this.name,
    required this.roleLabel,
    this.profilePhoto,
  });

  final String name;
  final String roleLabel;
  final String? profilePhoto;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.secondary,
      elevation: 4,
      shadowColor: Colors.black54,
      child: SafeArea(
        bottom: false,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          decoration: const BoxDecoration(
            border: Border(
              bottom: BorderSide(color: AppColors.borderLight),
            ),
            boxShadow: [
              BoxShadow(
                color: Color(0x4D000000),
                blurRadius: 20,
                offset: Offset(0, 2),
              ),
            ],
          ),
          child: Row(
            children: [
              Image.asset(
                'assets/images/logo.jpeg',
                width: 40,
                height: 40,
                fit: BoxFit.contain,
                errorBuilder: (_, __, ___) => const SizedBox(width: 40, height: 40),
              ),
              const SizedBox(width: 10),
              RichText(
                text: TextSpan(
                  style: Theme.of(context).textTheme.titleLarge,
                  children: const [
                    TextSpan(text: 'LVSF '),
                    TextSpan(
                      text: 'Force',
                      style: TextStyle(color: AppColors.primary),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              Row(
                children: [
                  _HeaderAvatar(photo: profilePhoto, name: name),
                  const SizedBox(width: 8),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        name,
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        roleLabel.toUpperCase(),
                        style: const TextStyle(
                          fontSize: 10,
                          color: AppColors.textMuted,
                          letterSpacing: 1,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

}

class _HeaderAvatar extends StatelessWidget {
  const _HeaderAvatar({required this.photo, required this.name});

  final String? photo;
  final String name;

  @override
  Widget build(BuildContext context) {
    final p = photo;
    if (p == null || p.isEmpty) {
      return _fallback();
    }
    if (p.startsWith('data:image')) {
      try {
        final i = p.indexOf(',');
        if (i > 0) {
          final bytes = base64Decode(p.substring(i + 1));
          return ClipOval(
            child: Image.memory(
              bytes,
              width: 36,
              height: 36,
              fit: BoxFit.cover,
            ),
          );
        }
      } catch (_) {}
    }
    if (p.startsWith('http')) {
      return ClipOval(
        child: Image.network(
          p,
          width: 36,
          height: 36,
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => _fallback(),
        ),
      );
    }
    return _fallback();
  }

  Widget _fallback() {
    return Container(
      width: 36,
      height: 36,
      decoration: const BoxDecoration(
        shape: BoxShape.circle,
        color: AppColors.primary,
      ),
      alignment: Alignment.center,
      child: Text(
        name.isNotEmpty ? name[0].toUpperCase() : '?',
        style: const TextStyle(
          fontWeight: FontWeight.w700,
          fontSize: 14,
          color: Colors.white,
        ),
      ),
    );
  }
}
