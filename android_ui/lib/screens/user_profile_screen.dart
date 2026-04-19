import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../services/api.dart';
import '../services/auth_notifier.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class UserProfileScreen extends StatefulWidget {
  const UserProfileScreen({super.key, required this.userId});

  final String userId;

  @override
  State<UserProfileScreen> createState() => _UserProfileScreenState();
}

class _UserProfileScreenState extends State<UserProfileScreen> {
  Map<String, dynamic>? _profile;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = context.read<AuthNotifier>();
    if (auth.userId == widget.userId) {
      if (mounted) context.go('/profile');
      return;
    }
    try {
      final res = await Api.dio.get('/users/profile/${widget.userId}');
      setState(() => _profile = res.data as Map<String, dynamic>?);
    } on DioException catch (_) {
      showAppToast('Profile not found', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              LvsfSecondaryButton(
                small: true,
                label: '← Back',
                onPressed: () {
                  if (context.canPop()) {
                    context.pop();
                  } else {
                    context.go('/feed');
                  }
                },
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else if (_profile == null)
            const Text('User not found', style: TextStyle(color: AppColors.textMuted))
          else
            LvsfCard(
              child: Column(
                children: [
                  _photo(_profile!),
                  const SizedBox(height: 16),
                  Text(
                    _profile!['name'] as String? ?? '',
                    style: const TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    (_profile!['role'] as String? ?? '').replaceAll('_', ' '),
                    style: const TextStyle(color: AppColors.textMuted),
                  ),
                  if (_profile!['designation'] != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      _profile!['designation'].toString(),
                      style: const TextStyle(fontSize: 14),
                    ),
                  ],
                  if (_profile!['idNumber'] != null) ...[
                    const SizedBox(height: 12),
                    Text(
                      'Employee ID: ${_profile!['idNumber']}',
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                  ],
                  if (_profile!['assignedClient'] is Map &&
                      (_profile!['assignedClient'] as Map)['buildingName'] != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      '📍 ${(_profile!['assignedClient'] as Map)['buildingName']}',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: AppColors.textMuted, fontSize: 13),
                    ),
                  ],
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    onPressed: () =>
                        context.push('/messages?with=${widget.userId}'),
                    icon: const Icon(Icons.mail_outline, size: 20),
                    label: const Text('Message'),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _photo(Map<String, dynamic> p) {
    final url = p['profilePhoto'] as String?;
    final name = p['name'] as String? ?? 'U';
    if (url != null && url.startsWith('data:image')) {
      try {
        final i = url.indexOf(',');
        if (i > 0) {
          final bytes = base64Decode(url.substring(i + 1));
          return ClipOval(
            child: Image.memory(bytes, width: 120, height: 120, fit: BoxFit.cover),
          );
        }
      } catch (_) {}
    }
    if (url != null && url.startsWith('http')) {
      return ClipOval(
        child: Image.network(url, width: 120, height: 120, fit: BoxFit.cover),
      );
    }
    return CircleAvatar(
      radius: 60,
      backgroundColor: AppColors.primary,
      child: Text(
        name.isNotEmpty ? name[0].toUpperCase() : '?',
        style: const TextStyle(fontSize: 40, color: Colors.white),
      ),
    );
  }
}
