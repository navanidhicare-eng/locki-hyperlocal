import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../services/customer_notification_service.dart';
import 'rental_marketplace_screen.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({Key? key}) : super(key: key);

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  final CustomerNotificationService _notifService = CustomerNotificationService();
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _refresh();
    _notifService.markAllAsRead();
  }

  Future<void> _refresh() async {
    setState(() => _loading = true);
    await _notifService.checkNewNotifications();
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final list = _notifService.cachedNotifications;

    return Scaffold(
      backgroundColor: AppConstants.backgroundLight,
      appBar: AppBar(
        title: const Text('Notifications', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.secondary,
        elevation: 0.5,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh Notifications',
            onPressed: _refresh,
          ),
        ],
      ),
      body: _loading && list.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : list.isEmpty
              ? _buildEmptyState()
              : RefreshIndicator(
                  onRefresh: _refresh,
                  child: ListView.separated(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                    itemCount: list.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (ctx, idx) {
                      final item = list[idx];
                      return _buildNotificationCard(item);
                    },
                  ),
                ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppConstants.primary.withOpacity(0.08),
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.notifications_none_rounded, size: 48, color: AppConstants.primary),
          ),
          const SizedBox(height: 16),
          const Text(
            'No Notifications Yet',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppConstants.secondary),
          ),
          const SizedBox(height: 6),
          const Text(
            'You will receive instant alerts whenever new\nservices or products are added in your town.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 12, color: AppConstants.textMuted),
          ),
        ],
      ),
    );
  }

  Widget _buildNotificationCard(CustomerNotificationItem item) {
    IconData icon;
    Color iconColor;
    Color bgColor;

    switch (item.type) {
      case 'new_service':
        icon = Icons.handyman_rounded;
        iconColor = AppConstants.primary;
        bgColor = AppConstants.primary.withOpacity(0.12);
        break;
      case 'new_product':
        icon = Icons.storefront_rounded;
        iconColor = Colors.indigo;
        bgColor = Colors.indigo.withOpacity(0.12);
        break;
      case 'promo':
      default:
        icon = Icons.local_offer_rounded;
        iconColor = Colors.teal;
        bgColor = Colors.teal.withOpacity(0.12);
        break;
    }

    final timeAgo = _formatTimeAgo(item.createdAt);

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: () {
        if (item.targetScreen == 'rentals') {
          Navigator.push(context, MaterialPageRoute(builder: (_) => const RentalMarketplaceScreen()));
        }
      },
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.grey.shade200),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.02),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: bgColor,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: iconColor, size: 24),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          item.title,
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppConstants.secondary),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        timeAgo,
                        style: const TextStyle(fontSize: 10.5, color: AppConstants.textDim, fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                  const SizedBox(height: 5),
                  Text(
                    item.message,
                    style: const TextStyle(fontSize: 12.5, color: Color(0xFF475569), height: 1.35),
                  ),
                  if (item.targetScreen == 'rentals') ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Text('Explore Rentals', style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold, color: iconColor)),
                        const SizedBox(width: 4),
                        Icon(Icons.arrow_forward_rounded, size: 12, color: iconColor),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _formatTimeAgo(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return '${dt.day}/${dt.month}';
  }
}

