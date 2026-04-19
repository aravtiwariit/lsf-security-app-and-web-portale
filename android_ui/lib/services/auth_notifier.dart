import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api.dart';
import 'live_location_service.dart';

/// Mirrors `frontend/src/context/AuthContext.tsx` storage keys (`lvsf_token`, `lvsf_user`).
class AuthNotifier extends ChangeNotifier {
  String? _token;
  Map<String, dynamic>? _user;

  String? get token => _token;
  Map<String, dynamic>? get user => _user;

  bool get isLoggedIn => _token != null && _token!.isNotEmpty;

  String? get userRole => _user?['role'] as String?;

  String? get userId => _user?['_id'] as String?;

  bool get isAdmin => userRole == 'admin';

  /// admin, manager, rounder_supervisor
  bool get isManagerRole => const [
        'admin',
        'manager',
        'rounder_supervisor',
      ].contains(userRole);

  bool get canAccessAdminAttendance => isManagerRole;

  bool get canAddEmployeeClient => isManagerRole;

  Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('lvsf_token');
    final raw = prefs.getString('lvsf_user');
    if (raw != null) {
      try {
        _user = jsonDecode(raw) as Map<String, dynamic>;
      } catch (_) {
        _user = null;
      }
    } else {
      _user = null;
    }
    notifyListeners();
  }

  Future<void> setSession(String token, Map<String, dynamic> user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('lvsf_token', token);
    await prefs.setString('lvsf_user', jsonEncode(user));
    _token = token;
    _user = user;
    notifyListeners();
  }

  Future<void> persistUser(Map<String, dynamic> user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('lvsf_user', jsonEncode(user));
    _user = user;
    notifyListeners();
  }

  /// Shallow merge like web `updateUser`.
  void updateUser(Map<String, dynamic> partial) {
    if (_user == null) return;
    const encoder = JsonEncoder();
    final merged = Map<String, dynamic>.from(_user!);
    partial.forEach((k, v) => merged[k] = v);
    _user = merged;
    notifyListeners();
    SharedPreferences.getInstance().then((p) {
      p.setString('lvsf_user', encoder.convert(_user));
    });
  }

  Future<void> logout() async {
    await LiveLocationService.instance.forceStop();
    try {
      if (_token != null &&
          _user != null &&
          (_user!['role'] as String?) != 'admin') {
        await Api.dio.post('/location/stop');
      }
    } catch (_) {}
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('lvsf_token');
    await prefs.remove('lvsf_user');
    _token = null;
    _user = null;
    notifyListeners();
  }

  void clearFromStorage() {
    _token = null;
    _user = null;
    notifyListeners();
  }
}
