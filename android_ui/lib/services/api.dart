import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'auth_notifier.dart';

/// Same contract as `frontend/src/utils/api.ts`:
/// - `baseUrl` defaults like `REACT_APP_API_URL` / localhost:5001/api
/// - Request: `Authorization: Bearer <lvsf_token>` when present
/// - Response 401: clear `lvsf_token` + `lvsf_user`, go to `/login`
class Api {
  Api._();

  static Dio? _dio;
  static GoRouter? _router;
  static AuthNotifier? _auth;

  static Dio get dio {
    final d = _dio;
    if (d == null) {
      throw StateError('Api.init() must be called before use');
    }
    return d;
  }

  /// Override with `--dart-define=API_BASE_URL=https://host/api`
  static String resolveBaseUrl() {
    const fromEnv = String.fromEnvironment('API_BASE_URL');
    if (fromEnv.isNotEmpty) return fromEnv;
    if (kIsWeb) return 'http://localhost:5001/api';
    if (!kIsWeb) {
      // ignore: avoid_web_libraries_in_flutter
      if (_isAndroid) return 'http://10.0.2.2:5001/api';
    }
    return 'http://localhost:5001/api';
  }

  /// Socket.IO origin (same as web: strip trailing `/api`).
  static String socketOrigin() {
    var b = resolveBaseUrl();
    if (b.endsWith('/api/')) return b.substring(0, b.length - 5);
    if (b.endsWith('/api')) return b.substring(0, b.length - 4);
    return b;
  }

  static bool get _isAndroid {
    if (kIsWeb) return false;
    return defaultTargetPlatform == TargetPlatform.android;
  }

  static void init({
    required GoRouter router,
    required AuthNotifier auth,
    String? baseUrl,
  }) {
    _router = router;
    _auth = auth;
    _dio = Dio(
      BaseOptions(
        baseUrl: baseUrl ?? resolveBaseUrl(),
        connectTimeout: const Duration(seconds: 20),
        receiveTimeout: const Duration(seconds: 30),
        headers: {'Accept': 'application/json'},
      ),
    );

    _dio!.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final prefs = await SharedPreferences.getInstance();
          final token = prefs.getString('lvsf_token');
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (err, handler) async {
          if (err.response?.statusCode == 401) {
            final prefs = await SharedPreferences.getInstance();
            await prefs.remove('lvsf_token');
            await prefs.remove('lvsf_user');
            _auth?.clearFromStorage();
            final r = _router;
            if (r != null) {
              r.go('/login');
            }
          }
          handler.next(err);
        },
      ),
    );
  }
}
