import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';

import '../services/api.dart';
import '../services/auth_notifier.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class _GridItem {
  const _GridItem({required this.label, required this.icon, required this.path});
  final String label;
  final IconData icon;
  final String path;
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  Map<String, dynamic>? _dutySummary;

  @override
  void initState() {
    super.initState();
    final auth = context.read<AuthNotifier>();
    if (auth.isAdmin) {
      _fetchDutySummary();
    }
  }

  Future<void> _fetchDutySummary() async {
    try {
      final res = await Api.dio.get('/users/duty-summary');
      setState(() => _dutySummary = res.data as Map<String, dynamic>?);
    } catch (_) {
      showAppToast('Failed to load duty summary', error: true);
    }
  }

  Future<void> _setOnDuty(bool next) async {
    final auth = context.read<AuthNotifier>();
    try {
      final res = await Api.dio.patch<Map<String, dynamic>>(
        '/users/me/on-duty',
        data: {'isOnDuty': next},
      );
      final d = res.data;
      if (d != null && d['isOnDuty'] != null) {
        auth.updateUser({'isOnDuty': d['isOnDuty']});
      }
      showAppToast(next ? 'On Duty' : 'Off Duty');
      if (!next) {
        try {
          await Api.dio.post('/location/stop');
        } catch (_) {}
      }
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Failed to update duty', error: true);
    }
  }

  Future<void> _setLiveSharing(bool next) async {
    final auth = context.read<AuthNotifier>();
    try {
      final res = await Api.dio.patch<Map<String, dynamic>>(
        '/users/me/location-sharing',
        data: {'isSharingLocation': next},
      );
      final d = res.data;
      if (d != null) {
        auth.updateUser({
          'isSharingLocation': d['isSharingLocation'],
          'canShareLocation': d['canShareLocation'],
        });
      }
      showAppToast(next ? 'Live location ON' : 'Live location OFF');
      if (!next) {
        try {
          await Api.dio.post('/location/stop');
        } catch (_) {}
      }
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Failed to update live location', error: true);
    }
  }

  Future<void> _openDutyModal() async {
    await _fetchDutySummary();
    if (!mounted) return;
    showDialog<void>(
      context: context,
      builder: (ctx) => const _DutySummaryDialog(),
    );
  }

  String _roleLabel(String? role) {
    switch (role) {
      case 'admin':
        return 'Administrator';
      case 'manager':
        return 'Manager';
      case 'rounder_supervisor':
        return 'Rounder Supervisor';
      case 'employee':
        return 'Security Personnel';
      default:
        return '';
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthNotifier>();
    final user = auth.user;
    final name = user?['name'] as String? ?? '';
    final role = user?['role'] as String? ?? '';
    final isAdmin = auth.isAdmin;
    final isManager = auth.isManagerRole;

    final adminButtons = [
      _GridItem(label: 'Payments', icon: Icons.payment, path: '/admin/payments'),
      _GridItem(label: 'Employees', icon: Icons.badge, path: '/admin/employees'),
      _GridItem(label: 'Clients', icon: Icons.business, path: '/admin/clients'),
      _GridItem(label: 'Billing', icon: Icons.receipt_long, path: '/admin/billing'),
      _GridItem(label: 'Bill history', icon: Icons.description_outlined, path: '/admin/bills'),
      _GridItem(label: 'Attendance', icon: Icons.calendar_today, path: '/admin/attendance'),
      _GridItem(label: 'Live Map', icon: Icons.map, path: '/admin/location'),
      _GridItem(label: 'Uniform stock', icon: Icons.checkroom, path: '/admin/uniform'),
      _GridItem(label: 'Issue uniform', icon: Icons.inventory_2, path: '/uniform/distribute'),
      _GridItem(label: 'Add Employee', icon: Icons.person_add, path: '/add-employee'),
      _GridItem(label: 'Add Client', icon: Icons.add_business, path: '/add-client'),
      _GridItem(label: 'My ID Card', icon: Icons.badge_outlined, path: '/id-card'),
      _GridItem(label: 'My Attendance', icon: Icons.event_available, path: '/my-attendance'),
      _GridItem(label: 'My Payments', icon: Icons.currency_rupee, path: '/my-payments'),
    ];

    final managerButtons = [
      _GridItem(label: 'Add Employee', icon: Icons.person_add, path: '/add-employee'),
      _GridItem(label: 'Add Client', icon: Icons.add_business, path: '/add-client'),
      _GridItem(label: 'Attendance', icon: Icons.calendar_today, path: '/admin/attendance'),
      _GridItem(label: 'Live Map', icon: Icons.map, path: '/admin/location'),
      _GridItem(label: 'Issue uniform', icon: Icons.inventory_2, path: '/uniform/distribute'),
      _GridItem(label: 'My ID Card', icon: Icons.badge_outlined, path: '/id-card'),
      _GridItem(label: 'My Attendance', icon: Icons.event_available, path: '/my-attendance'),
      _GridItem(label: 'My Payments', icon: Icons.currency_rupee, path: '/my-payments'),
    ];

    final employeeButtons = [
      _GridItem(label: 'Live Location', icon: Icons.my_location, path: '#profile'),
      _GridItem(label: 'My ID Card', icon: Icons.badge_outlined, path: '/id-card'),
      _GridItem(label: 'My Attendance', icon: Icons.event_available, path: '/my-attendance'),
      _GridItem(label: 'My Payments', icon: Icons.currency_rupee, path: '/my-payments'),
    ];

    final buttons = isAdmin
        ? adminButtons
        : isManager
            ? managerButtons
            : employeeButtons;

    final now = DateTime.now();
    final isOnDuty = user?['isOnDuty'] == true;
    final isSharing = user?['isSharingLocation'] == true;
    final canShare = user?['canShareLocation'] == true;

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _welcomeBanner(
            context,
            name: name,
            role: role,
            roleLabel: _roleLabel(role),
            now: now,
            isAdmin: isAdmin,
            onDutyTap: _openDutyModal,
            dutySummary: _dutySummary,
          ),
          if (!isAdmin) ...[
            const SizedBox(height: 16),
            LvsfCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Duty Status',
                              style: GoogleFonts.rajdhani(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: AppColors.primary,
                              ),
                            ),
                            Text(
                              'Set On Duty / Off Duty for today',
                              style: TextStyle(
                                fontSize: 12,
                                color: AppColors.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Row(
                        children: [
                          TextButton(
                            onPressed: () => _setOnDuty(true),
                            style: TextButton.styleFrom(
                              backgroundColor: isOnDuty
                                  ? AppColors.success
                                  : AppColors.bgInput,
                              foregroundColor: Colors.white,
                            ),
                            child: const Text('✅ On Duty'),
                          ),
                          const SizedBox(width: 8),
                          TextButton(
                            onPressed: () => _setOnDuty(false),
                            style: TextButton.styleFrom(
                              backgroundColor: !isOnDuty
                                  ? AppColors.danger
                                  : AppColors.bgInput,
                              foregroundColor: Colors.white,
                            ),
                            child: const Text('💤 Off Duty'),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const Divider(height: 24, color: AppColors.borderLight),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Live Location Sharing',
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 13,
                              ),
                            ),
                            Text(
                              canShare
                                  ? 'Share location to Admin (updates every 30 seconds)'
                                  : 'Admin has not enabled live location for your account',
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      FilledButton(
                        onPressed: canShare
                            ? () => _setLiveSharing(!isSharing)
                            : null,
                        style: FilledButton.styleFrom(
                          backgroundColor:
                              isSharing ? AppColors.danger : AppColors.primary,
                        ),
                        child: Text(isSharing ? 'Turn OFF' : 'Turn ON'),
                      ),
                    ],
                  ),
                  if (!isOnDuty && canShare && isSharing) ...[
                    const SizedBox(height: 8),
                    Text(
                      'You are Off Duty. Turn On Duty to actually share live location.',
                      style: TextStyle(
                        fontSize: 12,
                        color: AppColors.warning,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
          const SizedBox(height: 20),
          Text(
            'QUICK ACTIONS',
            style: GoogleFonts.rajdhani(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              letterSpacing: 1,
              color: AppColors.textMuted,
            ),
          ),
          const SizedBox(height: 14),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 3,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 0.85,
            ),
            itemCount: buttons.length,
            itemBuilder: (context, i) {
              final b = buttons[i];
              return _GridButton(
                label: b.label,
                icon: b.icon,
                onTap: () {
                  if (b.path == '#profile') {
                    context.go('/profile');
                  } else {
                    context.push(b.path);
                  }
                },
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _welcomeBanner(
    BuildContext context, {
    required String name,
    required String role,
    required String roleLabel,
    required DateTime now,
    required bool isAdmin,
    required VoidCallback onDutyTap,
    required Map<String, dynamic>? dutySummary,
  }) {
    return Container(
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppColors.secondary, Color(0xFF1E1E3A)],
        ),
        borderRadius: BorderRadius.circular(AppColors.radius),
        border: Border.all(color: AppColors.borderLight),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned(
            top: 0,
            right: 0,
            bottom: 0,
            width: MediaQuery.sizeOf(context).width * 0.4,
            child: Opacity(
              opacity: 0.2,
              child: Image.asset(
                'assets/images/security_team.png',
                fit: BoxFit.cover,
                alignment: Alignment.topCenter,
                errorBuilder: (_, __, ___) => const SizedBox(),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'WELCOME BACK',
                        style: TextStyle(
                          fontSize: 12,
                          color: AppColors.textMuted,
                          letterSpacing: 1,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        name,
                        style: GoogleFonts.rajdhani(
                          fontSize: 24,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 8),
                      LvsfBadge(role: role, label: roleLabel),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    if (isAdmin)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: OutlinedButton(
                          onPressed: onDutyTap,
                          child: Text(
                            '👷 On Duty: ${_dutyCountStr(dutySummary, 'onDuty')} · 💤 Off Duty: ${_dutyCountStr(dutySummary, 'offDuty')}',
                            style: const TextStyle(fontSize: 12),
                          ),
                        ),
                      ),
                    Text(
                      _weekday(now),
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppColors.textMuted,
                      ),
                    ),
                    Text(
                      '${now.day.toString().padLeft(2, '0')} ${_monthShort(now.month)}',
                      style: GoogleFonts.rajdhani(
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        color: AppColors.primary,
                      ),
                    ),
                    Text(
                      '${now.year}',
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _dutyCountStr(Map<String, dynamic>? s, String key) {
    if (s == null) return '—';
    final c = s['counts'];
    if (c is Map && c[key] != null) return '${c[key]}';
    return '—';
  }

  String _weekday(DateTime d) {
    const names = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    return names[d.weekday - 1];
  }

  String _monthShort(int m) {
    const names = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return names[m - 1];
  }
}

class _GridButton extends StatelessWidget {
  const _GridButton({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.bgCard,
      borderRadius: BorderRadius.circular(AppColors.radius),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppColors.radius),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppColors.radius),
            border: Border.all(color: AppColors.borderLight),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 28, color: AppColors.primary),
              const SizedBox(height: 10),
              Text(
                label,
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textLight,
                  letterSpacing: 0.3,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DutySummaryDialog extends StatefulWidget {
  const _DutySummaryDialog();

  @override
  State<_DutySummaryDialog> createState() => _DutySummaryDialogState();
}

class _DutySummaryDialogState extends State<_DutySummaryDialog> {
  bool _loading = true;
  Map<String, dynamic>? _summary;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get('/users/duty-summary');
      setState(() => _summary = res.data as Map<String, dynamic>?);
    } catch (_) {
      showAppToast('Failed to load duty summary', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final onDuty = (_summary?['onDuty'] as List?) ?? [];
    final offDuty = (_summary?['offDuty'] as List?) ?? [];
    final counts = _summary?['counts'] as Map?;

    return Dialog(
      backgroundColor: AppColors.bgCard,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppColors.radius),
        side: const BorderSide(color: AppColors.borderLight),
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 520, maxHeight: 560),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.all(20),
              child: Row(
                children: [
                  Text(
                    'Duty Summary',
                    style: GoogleFonts.rajdhani(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const Spacer(),
                  IconButton(
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(Icons.close, color: AppColors.textMuted),
                  ),
                ],
              ),
            ),
            const Divider(height: 1, color: AppColors.borderLight),
            Flexible(
              child: _loading
                  ? const Center(child: LvsfSpinner())
                  : SingleChildScrollView(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: LvsfCard(
                                  padding: const EdgeInsets.all(12),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'On Duty',
                                        style: TextStyle(
                                          fontSize: 11,
                                          color: AppColors.textMuted,
                                        ),
                                      ),
                                      Text(
                                        '${counts?['onDuty'] ?? 0}',
                                        style: GoogleFonts.rajdhani(
                                          fontSize: 22,
                                          fontWeight: FontWeight.w800,
                                          color: AppColors.success,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: LvsfCard(
                                  padding: const EdgeInsets.all(12),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'Off Duty',
                                        style: TextStyle(
                                          fontSize: 11,
                                          color: AppColors.textMuted,
                                        ),
                                      ),
                                      Text(
                                        '${counts?['offDuty'] ?? 0}',
                                        style: GoogleFonts.rajdhani(
                                          fontSize: 22,
                                          fontWeight: FontWeight.w800,
                                          color: AppColors.danger,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: _userColumn(
                                  '✅ On Duty',
                                  onDuty,
                                  AppColors.success,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: _userColumn(
                                  '💤 Off Duty',
                                  offDuty,
                                  AppColors.danger,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
            ),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Close'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      onPressed: _load,
                      child: const Text('Refresh'),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _userColumn(String title, List list, Color color) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: TextStyle(fontWeight: FontWeight.w800, color: color),
        ),
        const SizedBox(height: 8),
        ...list.map<Widget>((u) {
          final m = u as Map<String, dynamic>;
          final name = m['name'] as String? ?? '';
          final r = (m['role'] as String? ?? '').replaceAll('_', ' ');
          return Padding(
            padding: const EdgeInsets.only(bottom: 6),
            child: LvsfCard(
              padding: const EdgeInsets.all(10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    name,
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 13,
                    ),
                  ),
                  Text(
                    r,
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppColors.textMuted,
                    ),
                  ),
                ],
              ),
            ),
          );
        }),
        if (list.isEmpty)
          Text(
            title.contains('On')
                ? 'No one is On Duty.'
                : 'No one is Off Duty.',
            style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
          ),
      ],
    );
  }
}
