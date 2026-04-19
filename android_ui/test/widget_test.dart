// ignore_for_file: unused_import

import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:lvsf_app/app.dart';
import 'package:lvsf_app/router/app_router.dart';
import 'package:lvsf_app/services/api.dart';
import 'package:lvsf_app/services/auth_notifier.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('login screen shows welcome heading', (WidgetTester tester) async {
    final auth = AuthNotifier();
    await auth.load();
    final router = createAppRouter(auth);
    configureApi(router, auth);

    await tester.pumpWidget(
      ChangeNotifierProvider<AuthNotifier>.value(
        value: auth,
        child: LvsfApp(router: router),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Welcome Back'), findsOneWidget);
  });
}
