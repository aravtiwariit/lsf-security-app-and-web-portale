import 'package:flutter/material.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../utils/export_download.dart';
import '../widgets/lvsf_widgets.dart';

class AdminAttendanceScreen extends StatefulWidget {
  const AdminAttendanceScreen({super.key});

  @override
  State<AdminAttendanceScreen> createState() => _AdminAttendanceScreenState();
}

class _AdminAttendanceScreenState extends State<AdminAttendanceScreen> {
  bool _rounders = false;
  List<dynamic> _users = [];
  final _date = TextEditingController();
  final Map<String, String> _att = {};
  bool _loading = false;
  bool _saving = false;
  int _exportYear = DateTime.now().year;
  int _exportMonth = DateTime.now().month;
  bool _exporting = false;

  @override
  void initState() {
    super.initState();
    _date.text = DateTime.now().toIso8601String().split('T').first;
    _fetchUsers();
  }

  @override
  void dispose() {
    _date.dispose();
    super.dispose();
  }

  Future<void> _fetchUsers() async {
    setState(() => _loading = true);
    try {
      final role = _rounders ? 'rounder_supervisor' : 'employee';
      final res = await Api.dio.get('/users?role=$role');
      setState(() {
        _users = res.data as List<dynamic>;
        _att.clear();
      });
      await _fetchAttendance();
    } catch (_) {
      showAppToast('Failed to load users', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _fetchAttendance() async {
    if (_users.isEmpty) return;
    try {
      for (final u in _users) {
        final m = u as Map<String, dynamic>;
        final id = m['_id'] as String;
        final res = await Api.dio.get('/attendance?userId=$id&date=${_date.text}');
        final list = res.data as List<dynamic>;
        _att[id] = list.isNotEmpty
            ? (list.first as Map)['status'] as String? ?? 'absent'
            : 'absent';
      }
      if (mounted) setState(() {});
    } catch (_) {}
  }

  Future<void> _downloadMonthExcel() async {
    setState(() => _exporting = true);
    try {
      final section = _rounders ? 'rounders' : 'employees';
      final m = _exportMonth.toString().padLeft(2, '0');
      await downloadExportExcel(
        '/exports/attendance-month?year=$_exportYear&month=$_exportMonth&section=$section',
        'lvsf-attendance-$_exportYear-$m-$section.xlsx',
      );
      if (mounted) showAppToast('Share or save the file');
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    try {
      final records = _users.map((u) {
        final m = u as Map<String, dynamic>;
        final id = m['_id'] as String;
        return {
          'userId': id,
          'date': _date.text,
          'status': _att[id] ?? 'absent',
          'type': _rounders ? 'rounder' : 'user',
        };
      }).toList();
      await Api.dio.post('/attendance/bulk', data: {'records': records});
      showAppToast('Attendance saved!');
    } catch (_) {
      showAppToast('Failed to save attendance', error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  static const _colors = {
    'present': AppColors.success,
    'absent': AppColors.danger,
    'half_day': AppColors.warning,
    'leave': Color(0xFF8E44AD),
  };

  @override
  Widget build(BuildContext context) {
    final present = _att.values.where((s) => s == 'present').length;
    final absent = _att.values.where((s) => s == 'absent').length;

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const LvsfSectionTitle(
            emoji: '🗓️',
            highlight: 'Attendance',
            rest: '',
          ),
          const SizedBox(height: 16),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              FilledButton(
                onPressed: () {
                  setState(() => _rounders = false);
                  _fetchUsers();
                },
                style: FilledButton.styleFrom(
                  backgroundColor:
                      !_rounders ? AppColors.primary : AppColors.bgInput,
                ),
                child: const Text('👷 Employees'),
              ),
              FilledButton(
                onPressed: () {
                  setState(() => _rounders = true);
                  _fetchUsers();
                },
                style: FilledButton.styleFrom(
                  backgroundColor:
                      _rounders ? AppColors.primary : AppColors.bgInput,
                ),
                child: const Text('🚗 Rounders'),
              ),
              SizedBox(
                width: 160,
                child: TextField(
                  controller: _date,
                  decoration: const InputDecoration(labelText: 'Date'),
                  onSubmitted: (_) => _fetchAttendance(),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          LvsfCard(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  '📥 Monthly Excel (full month, all days)',
                  style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 12,
                  runSpacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    DropdownButton<int>(
                      value: _exportYear,
                      items: List.generate(4, (i) {
                        final y = DateTime.now().year - i;
                        return DropdownMenuItem(value: y, child: Text('$y'));
                      }),
                      onChanged: (v) {
                        if (v != null) setState(() => _exportYear = v);
                      },
                    ),
                    DropdownButton<int>(
                      value: _exportMonth,
                      items: List.generate(12, (i) {
                        final m = i + 1;
                        return DropdownMenuItem(
                            value: m, child: Text('Month $m'));
                      }),
                      onChanged: (v) {
                        if (v != null) setState(() => _exportMonth = v);
                      },
                    ),
                    OutlinedButton.icon(
                      onPressed: _exporting ? null : _downloadMonthExcel,
                      icon: const Icon(Icons.download, size: 18),
                      label: Text(_exporting ? '…' : 'Download'),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                const Text(
                  'Uses Employees / Rounders tab above. Includes P/½/A/L per day and duty-day totals.',
                  style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: _stat('Total', _users.length, AppColors.text),
              ),
              Expanded(
                child: _stat('Present', present, AppColors.success),
              ),
              Expanded(
                child: _stat('Absent', absent, AppColors.danger),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else
            ..._users.map((raw) {
              final u = raw as Map<String, dynamic>;
              final id = u['_id'] as String;
              final cur = _att[id] ?? 'absent';
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: LvsfCard(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          CircleAvatar(
                            backgroundColor: AppColors.primary,
                            child: Text(
                              (u['name'] as String? ?? '?')[0].toUpperCase(),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              u['name'] as String? ?? '',
                              style: const TextStyle(fontWeight: FontWeight.w600),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        children: ['present', 'absent', 'half_day', 'leave']
                            .map((st) {
                          final sel = cur == st;
                          final col = _colors[st] ?? AppColors.textMuted;
                          return ChoiceChip(
                            label: Text(st.replaceAll('_', ' ')),
                            selected: sel,
                            onSelected: (_) =>
                                setState(() => _att[id] = st),
                            selectedColor: col.withValues(alpha: 0.35),
                            labelStyle: TextStyle(
                              color: sel ? col : AppColors.textMuted,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          );
                        }).toList(),
                      ),
                    ],
                  ),
                ),
              );
            }),
          if (_users.isNotEmpty) ...[
            const SizedBox(height: 20),
            FilledButton(
              onPressed: _saving ? null : _save,
              child: Text(_saving ? '⏳ Saving...' : '💾 Save Attendance'),
            ),
          ],
        ],
      ),
    );
  }

  Widget _stat(String label, int value, Color color) {
    return LvsfCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        children: [
          Text(
            '$value',
            style: TextStyle(
              fontSize: 24,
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
