import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../screens/add_client_screen.dart';
import '../screens/add_employee_screen.dart';
import '../screens/admin_attendance_screen.dart';
import '../screens/admin_bill_history_screen.dart';
import '../screens/admin_billing_screen.dart';
import '../screens/admin_clients_screen.dart';
import '../screens/admin_employees_screen.dart';
import '../screens/admin_location_screen.dart';
import '../screens/admin_notifications_screen.dart';
import '../screens/admin_payments_screen.dart';
import '../screens/admin_uniform_screen.dart';
import '../screens/admin_users_screen.dart';
import '../screens/feed_screen.dart';
import '../screens/home_screen.dart';
import '../screens/id_card_screen.dart';
import '../screens/login_screen.dart';
import '../screens/messages_screen.dart';
import '../screens/my_attendance_screen.dart';
import '../screens/my_payments_screen.dart';
import '../screens/profile_screen.dart';
import '../screens/uniform_distribute_screen.dart';
import '../screens/user_profile_screen.dart';
import '../services/api.dart';
import '../services/auth_notifier.dart';
import '../widgets/lvsf_app_shell.dart';

String? _roleGuard(AuthNotifier auth, String path) {
  if (!auth.isLoggedIn) return null;
  final adminOnly = {
    '/admin/payments',
    '/admin/users',
    '/admin/employees',
    '/admin/clients',
    '/admin/billing',
    '/admin/notifications',
    '/admin/uniform',
    '/admin/bills',
  };
  if (adminOnly.contains(path) && !auth.isAdmin) return '/home';
  final mapRoles = {
    '/admin/location',
  };
  if (mapRoles.contains(path) && !auth.isManagerRole) return '/home';
  if (path == '/admin/attendance' && !auth.canAccessAdminAttendance) {
    return '/home';
  }
  if ((path == '/add-employee' || path == '/add-client') &&
      !auth.canAddEmployeeClient) {
    return '/home';
  }
  if (path == '/uniform/distribute' && !auth.isManagerRole) return '/home';
  return null;
}

GoRouter createAppRouter(AuthNotifier auth) {
  return GoRouter(
    initialLocation: '/login',
    refreshListenable: auth,
    redirect: (context, state) {
      final path = state.uri.path;
      final loggingIn = path == '/login';
      if (!auth.isLoggedIn && !loggingIn) return '/login';
      if (auth.isLoggedIn && loggingIn) return '/home';
      if (auth.isLoggedIn && path == '/') return '/home';
      final guard = _roleGuard(auth, path);
      if (guard != null) return guard;
      return null;
    },
    routes: [
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginScreen(),
      ),
      ShellRoute(
        builder: (context, state, child) => LvsfAppShell(child: child),
        routes: [
          GoRoute(
            path: '/home',
            pageBuilder: (context, state) => const NoTransitionPage<void>(
              child: HomeScreen(),
            ),
          ),
          GoRoute(
            path: '/feed',
            pageBuilder: (context, state) {
              final post = state.uri.queryParameters['post'];
              return NoTransitionPage<void>(
                child: FeedScreen(highlightPostId: post),
              );
            },
          ),
          GoRoute(
            path: '/messages',
            builder: (context, state) => MessagesScreen(
              key: ValueKey(state.uri.queryParameters['with'] ?? ''),
              initialPartnerId: state.uri.queryParameters['with'],
            ),
          ),
          GoRoute(
            path: '/profile',
            pageBuilder: (context, state) => const NoTransitionPage<void>(
              child: ProfileScreen(),
            ),
          ),
          GoRoute(
            path: '/user/:id',
            builder: (context, state) =>
                UserProfileScreen(userId: state.pathParameters['id']!),
          ),
          GoRoute(
            path: '/id-card',
            builder: (context, state) => const IdCardScreen(),
          ),
          GoRoute(
            path: '/my-attendance',
            builder: (context, state) => const MyAttendanceScreen(),
          ),
          GoRoute(
            path: '/my-payments',
            builder: (context, state) => const MyPaymentsScreen(),
          ),
          GoRoute(
            path: '/add-employee',
            builder: (context, state) => const AddEmployeeScreen(),
          ),
          GoRoute(
            path: '/add-client',
            builder: (context, state) => const AddClientScreen(),
          ),
          GoRoute(
            path: '/uniform/distribute',
            builder: (context, state) => const UniformDistributeScreen(),
          ),
          GoRoute(
            path: '/admin/payments',
            builder: (context, state) => const AdminPaymentsScreen(),
          ),
          GoRoute(
            path: '/admin/users',
            builder: (context, state) => const AdminUsersScreen(),
          ),
          GoRoute(
            path: '/admin/employees',
            builder: (context, state) => const AdminEmployeesScreen(),
          ),
          GoRoute(
            path: '/admin/clients',
            builder: (context, state) => const AdminClientsScreen(),
          ),
          GoRoute(
            path: '/admin/billing',
            builder: (context, state) => const AdminBillingScreen(),
          ),
          GoRoute(
            path: '/admin/bills',
            builder: (context, state) => const AdminBillHistoryScreen(),
          ),
          GoRoute(
            path: '/admin/attendance',
            builder: (context, state) => const AdminAttendanceScreen(),
          ),
          GoRoute(
            path: '/admin/location',
            builder: (context, state) => const AdminLocationScreen(),
          ),
          GoRoute(
            path: '/admin/notifications',
            builder: (context, state) => const AdminNotificationsScreen(),
          ),
          GoRoute(
            path: '/admin/uniform',
            builder: (context, state) => const AdminUniformScreen(),
          ),
        ],
      ),
    ],
  );
}

void configureApi(GoRouter router, AuthNotifier auth) {
  Api.init(router: router, auth: auth);
}
