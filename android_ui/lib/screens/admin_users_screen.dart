import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class AdminUsersScreen extends StatefulWidget {
  const AdminUsersScreen({super.key});

  @override
  State<AdminUsersScreen> createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends State<AdminUsersScreen> {
  List<dynamic> _users = [];
  bool _loading = true;
  Map<String, dynamic>? _edit;
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  String _role = 'employee';
  final _designation = TextEditingController();
  bool _canShare = false;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    _designation.dispose();
    super.dispose();
  }

  Future<void> _fetch() async {
    setState(() => _loading = true);
    try {
      final res = await Api.dio.get('/users');
      setState(() => _users = res.data as List<dynamic>);
    } catch (_) {
      showAppToast('Failed to load users', error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _openAdd() {
    _edit = null;
    _name.clear();
    _email.clear();
    _password.clear();
    _designation.clear();
    _role = 'employee';
    _canShare = false;
    _showModal();
  }

  void _openEdit(Map<String, dynamic> u) {
    _edit = u;
    _name.text = u['name'] as String? ?? '';
    _email.text = u['email'] as String? ?? '';
    _password.clear();
    _role = u['role'] as String? ?? 'employee';
    _designation.text = u['designation'] as String? ?? '';
    _canShare = u['canShareLocation'] == true;
    _showModal();
  }

  void _showModal() {
    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setSt) => AlertDialog(
          backgroundColor: AppColors.bgCard,
          title: Text(_edit == null ? 'Add User' : 'Edit User'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: _name,
                  decoration: const InputDecoration(labelText: 'Name'),
                ),
                TextField(
                  controller: _email,
                  decoration: const InputDecoration(labelText: 'Email'),
                ),
                TextField(
                  controller: _password,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: _edit == null ? 'Password' : 'Password (leave blank)',
                  ),
                ),
                DropdownButtonFormField<String>(
                  initialValue: _role,
                  decoration: const InputDecoration(labelText: 'Role'),
                  items: const [
                    DropdownMenuItem(value: 'employee', child: Text('Employee')),
                    DropdownMenuItem(
                      value: 'rounder_supervisor',
                      child: Text('Rounder Supervisor'),
                    ),
                    DropdownMenuItem(value: 'manager', child: Text('Manager')),
                    DropdownMenuItem(value: 'admin', child: Text('Admin')),
                  ],
                  onChanged: (v) => setSt(() => _role = v ?? 'employee'),
                ),
                if (_role != 'admin')
                  CheckboxListTile(
                    value: _canShare,
                    onChanged: (v) => setSt(() => _canShare = v ?? false),
                    title: const Text(
                      'Allow Live Location',
                      style: TextStyle(fontSize: 12),
                    ),
                  ),
                TextField(
                  controller: _designation,
                  decoration: const InputDecoration(labelText: 'Designation'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () async {
                Navigator.pop(ctx);
                await _submit();
              },
              child: Text(_edit == null ? 'Add User' : 'Update'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _submit() async {
    try {
      if (_edit != null) {
        final data = <String, dynamic>{
          'name': _name.text,
          'email': _email.text,
          'role': _role,
          'designation': _designation.text,
          'canShareLocation': _canShare,
        };
        if (_password.text.isNotEmpty) data['password'] = _password.text;
        await Api.dio.put('/users/${_edit!['_id']}', data: data);
        showAppToast('User updated');
      } else {
        await Api.dio.post('/users', data: {
          'name': _name.text,
          'email': _email.text,
          'password': _password.text,
          'role': _role,
          'designation': _designation.text,
          'canShareLocation': _canShare,
        });
        showAppToast('User added');
      }
      _fetch();
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Failed', error: true);
    }
  }

  Future<void> _delete(String id) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bgCard,
        title: const Text('Delete user?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await Api.dio.delete('/users/$id');
      showAppToast('Deleted');
      _fetch();
    } catch (_) {
      showAppToast('Failed to delete', error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final fmt = NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 0);

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 100),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Expanded(
                child: LvsfSectionTitle(
                  emoji: '👥',
                  highlight: 'User',
                  rest: ' Management',
                ),
              ),
              FilledButton(
                onPressed: _openAdd,
                child: const Text('+ Add User'),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(child: LvsfSpinner())
          else
            LvsfCard(
              padding: EdgeInsets.zero,
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: DataTable(
                  headingTextStyle: const TextStyle(
                    fontSize: 11,
                    color: AppColors.textMuted,
                    fontWeight: FontWeight.w700,
                  ),
                  columns: const [
                    DataColumn(label: Text('Name')),
                    DataColumn(label: Text('Email')),
                    DataColumn(label: Text('Role')),
                    DataColumn(label: Text('Location')),
                    DataColumn(label: Text('Designation')),
                    DataColumn(label: Text('Paid')),
                    DataColumn(label: Text('Actions')),
                  ],
                  rows: _users.map((raw) {
                    final u = raw as Map<String, dynamic>;
                    final role = u['role'] as String? ?? '';
                    return DataRow(
                      cells: [
                        DataCell(Text(u['name'] as String? ?? '')),
                        DataCell(Text(
                          u['email'] as String? ?? '',
                          style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                        )),
                        DataCell(LvsfBadge(role: role)),
                        DataCell(Text(
                          role == 'admin'
                              ? '—'
                              : u['canShareLocation'] == true
                                  ? 'Allowed'
                                  : 'Disabled',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: u['canShareLocation'] == true
                                ? AppColors.success
                                : AppColors.textMuted,
                          ),
                        )),
                        DataCell(Text(u['designation'] as String? ?? '—')),
                        DataCell(Text(
                          fmt.format((u['totalPaid'] as num?)?.toDouble() ?? 0),
                          style: const TextStyle(
                            color: AppColors.success,
                            fontWeight: FontWeight.w600,
                          ),
                        )),
                        DataCell(
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              TextButton(
                                onPressed: () => _openEdit(u),
                                child: const Text('Edit'),
                              ),
                              TextButton(
                                onPressed: () => _delete(u['_id'] as String),
                                child: const Text(
                                  'Del',
                                  style: TextStyle(color: AppColors.danger),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    );
                  }).toList(),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
