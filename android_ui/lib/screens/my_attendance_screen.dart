import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../services/api.dart';
import '../services/auth_notifier.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class MyAttendanceScreen extends StatefulWidget {
  const MyAttendanceScreen({super.key});

  @override
  State<MyAttendanceScreen> createState() => _MyAttendanceScreenState();
}

class _MyAttendanceScreenState extends State<MyAttendanceScreen> {
  List<dynamic> _records = [];
  bool _loading = true;
  String _month = DateFormat('yyyy-MM').format(DateTime.now());

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    final uid = context.read<AuthNotifier>().userId;
    if (uid == null) return;
    setState(() => _loading = true);
    try {
      final parts = _month.split('-');
      final y = int.parse(parts[0]);
      final m = int.parse(parts[1]);
      final last = DateTime(y, m + 1, 0).day;
      final from = '$_month-01';
      final to = '$_month-${last.toString().padLeft(2, '0')}';
      final res = await Api.dio.get('/attendance?userId=$uid&from=$from&to=$to');
      setState(() => _records = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Failed to load attendance', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Map<String, Map<String, dynamic>> get _statusCfg => {
        'present': {'emoji': '✅', 'color': AppColors.success, 'label': 'Present'},
        'absent': {'emoji': '❌', 'color': AppColors.danger, 'label': 'Absent'},
        'half_day': {'emoji': '🕑', 'color': AppColors.warning, 'label': 'Half Day'},
        'leave': {'emoji': '🏖️', 'color': const Color(0xFF8E44AD), 'label': 'Leave'},
      };

  @override
  Widget build(BuildContext context) {
    final present = _records.where((r) => (r as Map)['status'] == 'present').length;
    final absent = _records.where((r) => (r as Map)['status'] == 'absent').length;
    final half = _records.where((r) => (r as Map)['status'] == 'half_day').length;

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
                    context.go('/home');
                  }
                },
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: LvsfSectionTitle(
                  emoji: '📅',
                  highlight: 'My',
                  rest: ' Attendance',
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          ListTile(
            tileColor: AppColors.bgInput,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppColors.radiusSm),
            ),
            title: const Text('MONTH', style: TextStyle(fontSize: 12, color: AppColors.textMuted)),
            subtitle: Text(_month, style: const TextStyle(color: AppColors.text)),
            trailing: const Icon(Icons.calendar_month),
            onTap: () async {
              final y = int.parse(_month.split('-')[0]);
              final m = int.parse(_month.split('-')[1]);
              final d = await showDatePicker(
                context: context,
                initialDate: DateTime(y, m),
                firstDate: DateTime(2020),
                lastDate: DateTime(2035),
              );
              if (d != null) {
                setState(() => _month = DateFormat('yyyy-MM').format(d));
                _fetch();
              }
            },
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(child: _statCard('Present', present, AppColors.success)),
              const SizedBox(width: 12),
              Expanded(child: _statCard('Absent', absent, AppColors.danger)),
              const SizedBox(width: 12),
              Expanded(child: _statCard('Half Day', half, AppColors.warning)),
            ],
          ),
          const SizedBox(height: 20),
          if (_loading)
            const Center(child: Padding(
              padding: EdgeInsets.all(40),
              child: LvsfSpinner(),
            ))
          else if (_records.isEmpty)
            const Padding(
              padding: EdgeInsets.all(40),
              child: Text(
                'No attendance records for this month',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.textMuted),
              ),
            )
          else
            ..._records.map((raw) {
              final r = raw as Map<String, dynamic>;
              final st = r['status'] as String? ?? '';
              final cfg = _statusCfg[st] ??
                  {
                    'emoji': '❓',
                    'color': AppColors.textMuted,
                    'label': st,
                  };
              final date = DateTime.tryParse(r['date'] as String? ?? '');
              return Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: LvsfCard(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        date != null
                            ? DateFormat('EEE, dd MMM').format(date)
                            : '',
                        style: const TextStyle(
                          fontWeight: FontWeight.w600,
                          fontSize: 13,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: (cfg['color'] as Color).withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: (cfg['color'] as Color).withValues(alpha: 0.35),
                          ),
                        ),
                        child: Text(
                          '${cfg['emoji']} ${cfg['label']}',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: cfg['color'] as Color,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _statCard(String label, int value, Color color) {
    return LvsfCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        children: [
          Text(
            '$value',
            style: TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w700,
              color: color,
            ),
          ),
          Text(
            label.toUpperCase(),
            style: const TextStyle(
              fontSize: 11,
              color: AppColors.textMuted,
            ),
          ),
        ],
      ),
    );
  }
}
