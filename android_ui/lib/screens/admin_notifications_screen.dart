import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class AdminNotificationsScreen extends StatefulWidget {
  const AdminNotificationsScreen({super.key});

  @override
  State<AdminNotificationsScreen> createState() =>
      _AdminNotificationsScreenState();
}

class _AdminNotificationsScreenState extends State<AdminNotificationsScreen> {
  List<dynamic> _rows = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get('/notifications/admin');
      setState(() => _rows = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Failed to load notifications', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _open(Map<String, dynamic> n) {
    final type = n['type'] as String? ?? '';
    final meta = n['meta'] as Map<String, dynamic>?;
    if (type == 'feed_post' && meta != null && meta['postId'] != null) {
      context.go('/feed?post=${meta['postId']}');
      return;
    }
    final emp = meta?['employeeUserId']?.toString();
    if (emp != null) {
      context.push('/user/$emp');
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
              const Expanded(
                child: LvsfSectionTitle(
                  emoji: '🔔',
                  highlight: 'Notifications',
                  rest: '',
                ),
              ),
              TextButton(onPressed: _load, child: const Text('Refresh')),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: Padding(
              padding: EdgeInsets.all(48),
              child: LvsfSpinner(),
            ))
          else if (_rows.isEmpty)
            const Padding(
              padding: EdgeInsets.all(40),
              child: Text(
                'No notifications yet.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.textMuted),
              ),
            )
          else
            ..._rows.map((raw) {
              final n = raw as Map<String, dynamic>;
              final title = n['title'] as String? ?? '';
              final body = n['body'] as String? ?? '';
              final created = n['createdAt'] as String? ?? '';
              final from = n['fromUserId'] as Map<String, dynamic>?;
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Material(
                  color: AppColors.bgCard,
                  borderRadius: BorderRadius.circular(AppColors.radius),
                  child: InkWell(
                    onTap: () => _open(n),
                    borderRadius: BorderRadius.circular(AppColors.radius),
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(AppColors.radius),
                        border: Border.all(color: AppColors.borderLight),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            created,
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppColors.textMuted,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            title,
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 15,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            body,
                            style: const TextStyle(
                              fontSize: 13,
                              color: AppColors.textMuted,
                            ),
                          ),
                          if (from != null && from['_id'] != null) ...[
                            const SizedBox(height: 8),
                            TextButton(
                              onPressed: () =>
                                  context.push('/user/${from['_id']}'),
                              child: Text(
                                'View ${from['name'] ?? 'profile'}',
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
