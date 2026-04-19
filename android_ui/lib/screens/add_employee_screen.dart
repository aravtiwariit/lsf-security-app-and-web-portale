import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import '../services/api.dart';
import '../theme/app_colors.dart';
import '../utils/app_toast.dart';
import '../widgets/lvsf_widgets.dart';

class AddEmployeeScreen extends StatefulWidget {
  const AddEmployeeScreen({super.key});

  @override
  State<AddEmployeeScreen> createState() => _AddEmployeeScreenState();
}

class _AddEmployeeScreenState extends State<AddEmployeeScreen> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _designation = TextEditingController();
  final _address = TextEditingController();
  final _idNumber = TextEditingController();
  final _phone = TextEditingController();
  String _role = 'employee';
  String _serviceType = 'Watchman';
  String _assignedClient = '';
  bool _canShareLocation = false;
  String _idProof = '';
  String _empPhoto = '';
  String _signature = '';
  List<dynamic> _clients = [];
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    Api.dio.get('/clients').then((r) {
      if (mounted) setState(() => _clients = r.data as List<dynamic>);
    }).catchError((_) {});
  }

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    _designation.dispose();
    _address.dispose();
    _idNumber.dispose();
    _phone.dispose();
    super.dispose();
  }

  Future<void> _pick(void Function(String) set) async {
    final x = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      imageQuality: 85,
    );
    if (x == null) return;
    final bytes = await x.readAsBytes();
    if (bytes.length > 3 * 1024 * 1024) {
      showAppToast('File too large (max 3MB)', error: true);
      return;
    }
    final b64 = base64Encode(bytes);
    set('data:image/jpeg;base64,$b64');
  }

  Future<void> _submit() async {
    if (_name.text.trim().isEmpty ||
        _idNumber.text.trim().isEmpty ||
        _email.text.trim().isEmpty ||
        _password.text.length < 6) {
      showAppToast('Name, Employee ID, email and password (6+ chars) required', error: true);
      return;
    }
    setState(() => _loading = true);
    try {
      await Api.dio.post('/employees/with-login', data: {
        'name': _name.text.trim(),
        'email': _email.text.trim(),
        'password': _password.text,
        'role': _role,
        'employeeId': _idNumber.text.trim(),
        'phone': _phone.text.trim().isEmpty ? null : _phone.text.trim(),
        'address': _address.text.trim().isEmpty ? null : _address.text.trim(),
        'designation': _designation.text.trim().isEmpty ? null : _designation.text.trim(),
        'serviceType': _serviceType,
        'assignedClient': _assignedClient.isEmpty ? null : _assignedClient,
        'canShareLocation': _canShareLocation,
        'idProofPhoto': _idProof.isEmpty ? null : _idProof,
        'employeePhoto': _empPhoto.isEmpty ? null : _empPhoto,
        'signature': _signature.isEmpty ? null : _signature,
      });
      showAppToast('Employee registered with login!');
      if (mounted) context.pop();
    } on DioException catch (e) {
      final m = e.response?.data is Map
          ? (e.response!.data as Map)['message']?.toString()
          : null;
      showAppToast(m ?? 'Failed to add employee', error: true);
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
                    context.go('/home');
                  }
                },
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: LvsfSectionTitle(
                  emoji: '➕',
                  highlight: 'Register',
                  rest: ' + login',
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          LvsfCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextField(
                  controller: _name,
                  decoration: const InputDecoration(
                    labelText: 'FULL NAME *',
                    hintText: 'Employee full name',
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _idNumber,
                  decoration: const InputDecoration(
                    labelText: 'EMPLOYEE ID * (unique)',
                    hintText: 'Shown on ID card',
                  ),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: _role,
                  decoration: const InputDecoration(labelText: 'ROLE *'),
                  items: const [
                    DropdownMenuItem(value: 'employee', child: Text('Employee')),
                    DropdownMenuItem(value: 'manager', child: Text('Manager')),
                    DropdownMenuItem(
                      value: 'rounder_supervisor',
                      child: Text('Rounder supervisor'),
                    ),
                  ],
                  onChanged: (v) => setState(() => _role = v ?? 'employee'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(
                    labelText: 'EMAIL (login) *',
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _password,
                  obscureText: true,
                  decoration: const InputDecoration(
                    labelText: 'PASSWORD *',
                    hintText: 'Min 6 characters',
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(labelText: 'PHONE'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _designation,
                  decoration: const InputDecoration(labelText: 'DESIGNATION'),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _address,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'ADDRESS',
                    hintText: 'Home address',
                  ),
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  value: _canShareLocation,
                  onChanged: (v) => setState(() => _canShareLocation = v),
                  title: const Text('Allow live location'),
                  subtitle: const Text('User can turn on map sharing when on duty'),
                  contentPadding: EdgeInsets.zero,
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: _serviceType,
                  decoration: const InputDecoration(labelText: 'SERVICE TYPE'),
                  items: const [
                    DropdownMenuItem(value: 'Watchman', child: Text('Watchman')),
                    DropdownMenuItem(value: 'Bouncer', child: Text('Bouncer')),
                    DropdownMenuItem(value: 'Sweeper', child: Text('Sweeper')),
                  ],
                  onChanged: (v) => setState(() => _serviceType = v ?? 'Watchman'),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  value: _assignedClient.isEmpty ? '' : _assignedClient,
                  decoration: const InputDecoration(
                    labelText: 'ASSIGNED CLIENT (OPTIONAL)',
                  ),
                  items: [
                    const DropdownMenuItem(
                      value: '',
                      child: Text('-- Select Client --'),
                    ),
                    ..._clients.map((c) {
                      final m = c as Map<String, dynamic>;
                      return DropdownMenuItem(
                        value: m['_id'] as String,
                        child: Text(m['buildingName'] as String? ?? ''),
                      );
                    }),
                  ],
                  onChanged: (v) => setState(() => _assignedClient = v ?? ''),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: _photoSlot(
                        'ID Proof',
                        _idProof,
                        () => _pick((s) => setState(() => _idProof = s)),
                        () => setState(() => _idProof = ''),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _photoSlot(
                        'Employee Photo',
                        _empPhoto,
                        () => _pick((s) => setState(() => _empPhoto = s)),
                        () => setState(() => _empPhoto = ''),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _photoSlot(
                        'Signature',
                        _signature,
                        () => _pick((s) => setState(() => _signature = s)),
                        () => setState(() => _signature = ''),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: _loading ? null : () => context.pop(),
                        child: const Text('Cancel'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      flex: 2,
                      child: FilledButton(
                        onPressed: _loading ? null : _submit,
                        child: Text(_loading ? '⏳ Saving...' : '✅ Register'),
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

  Widget _photoSlot(
    String label,
    String value,
    VoidCallback onPick,
    VoidCallback onClear,
  ) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            color: AppColors.textMuted,
            fontWeight: FontWeight.w600,
            letterSpacing: 1,
          ),
        ),
        const SizedBox(height: 6),
        if (value.isEmpty)
          OutlinedButton(
            onPressed: onPick,
            child: const Text('📷 Upload'),
          )
        else
          Stack(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(AppColors.radiusSm),
                child: Image.memory(
                  base64Decode(value.split(',')[1]),
                  width: 80,
                  height: 80,
                  fit: BoxFit.cover,
                ),
              ),
              Positioned(
                top: -4,
                right: -4,
                child: IconButton(
                  onPressed: onClear,
                  icon: const Icon(Icons.close, size: 16),
                  style: IconButton.styleFrom(
                    backgroundColor: AppColors.danger,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.all(4),
                    minimumSize: const Size(24, 24),
                  ),
                ),
              ),
            ],
          ),
      ],
    );
  }
}
