import 'dart:convert';

import 'package:flutter/material.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../utils/export_download.dart';
import '../widgets/lvsf_widgets.dart';

class AdminEmployeesScreen extends StatefulWidget {
  const AdminEmployeesScreen({super.key});

  @override
  State<AdminEmployeesScreen> createState() => _AdminEmployeesScreenState();
}

class _AdminEmployeesScreenState extends State<AdminEmployeesScreen> {
  List<dynamic> _employees = [];
  bool _loading = true;
  bool _exporting = false;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get('/employees');
      setState(() => _employees = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Failed to load employees', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _delete(String id) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bgCard,
        title: const Text('Remove employee?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await Api.dio.delete('/employees/$id');
      showAppToast('Removed');
      _fetch();
    } catch (_) {
      showAppToast('Failed', error: true);
    }
  }

  Future<void> _exportRegistry() async {
    setState(() => _exporting = true);
    try {
      await downloadExportExcel(
        '/exports/employees-registry',
        'lvsf-employee-registry.xlsx',
      );
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  Future<void> _exportPortal() async {
    setState(() => _exporting = true);
    try {
      await downloadExportExcel(
        '/exports/portal-employees',
        'lvsf-portal-employees.xlsx',
      );
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  static const _svc = {
    'Watchman': Color(0xFF2980B9),
    'Bouncer': Color(0xFF8E44AD),
    'Sweeper': Color(0xFF16A085),
  };

  void _showDetail(Map<String, dynamic> s) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bgCard,
        title: const Text('Employee Profile'),
        content: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              Center(child: _empPhoto(s, large: true)),
              const SizedBox(height: 8),
              Text(
                s['name'] as String? ?? '',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                ),
              ),
              Text(
                'ID: ${s['idNumber']}',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 11,
                  color: AppColors.textMuted,
                ),
              ),
              const Divider(),
              _row('Service Type', s['serviceType'] as String? ?? ''),
              _row('Address', s['address'] as String? ?? '—'),
              _row(
                'Client',
                (s['assignedClient'] is Map)
                    ? (s['assignedClient'] as Map)['buildingName'] as String? ??
                        '—'
                    : '—',
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  Widget _row(String a, String b) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(a, style: const TextStyle(color: AppColors.textMuted)),
          Flexible(child: Text(b, textAlign: TextAlign.right)),
        ],
      ),
    );
  }

  Widget _empPhoto(Map<String, dynamic> e, {bool large = false}) {
    final sz = large ? 80.0 : 52.0;
    final p = e['employeePhoto'] as String?;
    if (p != null && p.startsWith('data:image')) {
      try {
        final i = p.indexOf(',');
        final bytes = base64Decode(p.substring(i + 1));
        return ClipOval(
          child: Image.memory(bytes, width: sz, height: sz, fit: BoxFit.cover),
        );
      } catch (_) {}
    }
    return CircleAvatar(
      radius: sz / 2,
      backgroundColor: AppColors.primary,
      child: Text(
        (e['name'] as String? ?? '?')[0].toUpperCase(),
        style: TextStyle(
          fontSize: large ? 28 : 20,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const LvsfSectionTitle(
            emoji: '👷',
            highlight: 'Employee',
            rest: ' List',
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton.icon(
                onPressed: _exporting ? null : _exportRegistry,
                icon: const Icon(Icons.download, size: 18),
                label: const Text('Registry Excel'),
              ),
              OutlinedButton.icon(
                onPressed: _exporting ? null : _exportPortal,
                icon: const Icon(Icons.download, size: 18),
                label: const Text('Portal users Excel'),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else
            ..._employees.map((raw) {
              final e = raw as Map<String, dynamic>;
              final st = e['serviceType'] as String? ?? 'Watchman';
              final c = _svc[st] ?? AppColors.primary;
              final ac = e['assignedClient'];
              final bn = ac is Map ? ac['buildingName'] as String? : null;
              return Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: LvsfCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          _empPhoto(e),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  e['name'] as String? ?? '',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                Text(
                                  'ID: ${e['idNumber']}',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: AppColors.textMuted,
                                  ),
                                ),
                                Container(
                                  margin: const EdgeInsets.only(top: 4),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                    vertical: 2,
                                  ),
                                  decoration: BoxDecoration(
                                    color: c.withValues(alpha: 0.15),
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(
                                      color: c.withValues(alpha: 0.4),
                                    ),
                                  ),
                                  child: Text(
                                    st,
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w600,
                                      color: c,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      if (bn != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: Text(
                            '📍 $bn',
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppColors.textMuted,
                            ),
                          ),
                        ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              onPressed: () => _showDetail(e),
                              child: const Text('View'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          FilledButton(
                            style: FilledButton.styleFrom(
                              backgroundColor: AppColors.danger,
                            ),
                            onPressed: () => _delete(e['_id'] as String),
                            child: const Text('Delete'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              );
            }),
          if (!_loading && _employees.isEmpty)
            const Padding(
              padding: EdgeInsets.all(48),
              child: Text(
                'No employees yet. Add one!',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.textMuted),
              ),
            ),
        ],
      ),
    );
  }
}
