// Generate Android/iOS host projects: `cd android_ui && flutter create .`
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'app.dart';
import 'router/app_router.dart';
import 'services/api.dart';
import 'services/auth_notifier.dart';
import 'services/live_location_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final auth = AuthNotifier();
  await auth.load();

  final router = createAppRouter(auth);
  configureApi(router, auth);

  auth.addListener(() {
    LiveLocationService.instance.sync(auth);
  });

  if (auth.isLoggedIn) {
    try {
      final res = await Api.dio.get<Map<String, dynamic>>('/auth/me');
      final data = res.data;
      if (data != null) {
        await auth.persistUser(data);
      }
    } catch (_) {
      /* stale token — next API call may 401 and clear session */
    }
  }

  await LiveLocationService.instance.sync(auth);

  runApp(
    ChangeNotifierProvider<AuthNotifier>.value(
      value: auth,
      child: LvsfApp(router: router),
    ),
  );
}
