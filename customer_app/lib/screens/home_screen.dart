import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../core/constants.dart';
import '../models/category_model.dart';
import '../models/service_model.dart';
import '../services/api_service.dart';
import '../services/app_update_service.dart';
import '../services/customer_notification_service.dart';
import 'buy_sell_screen.dart';
import 'category_detail_screen.dart';
import 'institutes_list_screen.dart';
import 'jobs_list_screen.dart';
import 'login_screen.dart';
import 'my_orders_screen.dart';
import 'notifications_screen.dart';
import 'quick_request_screen.dart';
import 'rental_marketplace_screen.dart';
import 'services_hub_screen.dart';
import 'shop_marketplace_screen.dart';
import 'smart_search_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({Key? key}) : super(key: key);

  static bool hasShownLoginPromo = false;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with WidgetsBindingObserver {
  final ApiService _api = ApiService();
  List<ServiceCategory> _categories = [];
  List<ServiceItem> _trendingServices = [];
  bool _loading = true;

  late PageController _bannerController;
  int _currentBannerIndex = 0;
  Timer? _bannerTimer;

  late PageController _adBannerController;
  int _currentAdIndex = 0;
  Timer? _adTimer;

  int _currentSpotlightIndex = 0;
  Timer? _spotlightTimer;

  List<Map<String, dynamic>> _spotlightEvents = [];
  List<Map<String, dynamic>> _adBanners = [];
  List<Map<String, dynamic>> _promoBanners = [];
  Map<String, dynamic>? _popupPromo;
  Timer? _promoSyncTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _loadData();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await _api.loadSelectedLocation();
      await AppUpdateService.loadInstalledVersion();
      if (mounted) setState(() {});
      if (mounted) AppUpdateService.checkForUpdates(context);
    });
    _bannerController = PageController();
    _startBannerTimer();
    _adBannerController = PageController(viewportFraction: 0.78);
    _startAdTimer();
    _startSpotlightTimer();

    // Start Real-Time Customer Notification Service (No Firebase needed)
    CustomerNotificationService().start();

    // Auto-sync banners from Admin every 6 seconds
    _promoSyncTimer = Timer.periodic(const Duration(seconds: 6), (_) {
      if (mounted) {
        _syncPromotions();
      }
    });

    // Show Login Popup if active on backend
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Future.delayed(const Duration(milliseconds: 700), () {
        if (mounted && !HomeScreen.hasShownLoginPromo && _popupPromo != null) {
          HomeScreen.hasShownLoginPromo = true;
          _showClothingShopPopup(context);
        }
      });
    });
  }

  void _startSpotlightTimer() {
    _spotlightTimer = Timer.periodic(const Duration(seconds: 6), (timer) {
      if (mounted && _spotlightEvents.length > 1) {
        setState(() {
          _currentSpotlightIndex = (_currentSpotlightIndex + 1) % _spotlightEvents.length;
        });
      }
    });
  }

  void _startBannerTimer() {
    _bannerTimer = Timer.periodic(const Duration(seconds: 4), (timer) {
      if (_bannerController.hasClients && _promoBanners.length > 1) {
        final next = (_currentBannerIndex + 1) % _promoBanners.length;
        _bannerController.animateToPage(
          next,
          duration: const Duration(milliseconds: 600),
          curve: Curves.easeInOutCubic,
        );
      }
    });
  }

  void _startAdTimer() {
    _adTimer = Timer.periodic(const Duration(seconds: 5), (timer) {
      if (_adBannerController.hasClients && _adBanners.length > 1) {
        final next = (_currentAdIndex + 1) % _adBanners.length;
        _adBannerController.animateToPage(
          next,
          duration: const Duration(milliseconds: 600),
          curve: Curves.easeInOutCubic,
        );
      }
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    CustomerNotificationService().stop();
    _promoSyncTimer?.cancel();
    _bannerTimer?.cancel();
    _bannerController.dispose();
    _adTimer?.cancel();
    _adBannerController.dispose();
    _spotlightTimer?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && mounted) {
      AppUpdateService.checkForUpdates(context);
      CustomerNotificationService().checkNewNotifications();
    }
  }

  void _showClothingShopPopup(BuildContext context) {
    showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Dismiss Clothing Store Promo',
      barrierColor: Colors.black.withValues(alpha: 0.65),
      transitionDuration: const Duration(milliseconds: 380),
      transitionBuilder: (context, anim, secAnim, child) {
        final curved = CurvedAnimation(parent: anim, curve: Curves.easeOutBack);
        return ScaleTransition(
          scale: Tween<double>(begin: 0.75, end: 1.0).animate(curved),
          child: FadeTransition(
            opacity: anim,
            child: child,
          ),
        );
      },
      pageBuilder: (dialogContext, anim, secAnim) {
        final screenWidth = MediaQuery.of(dialogContext).size.width;
        final screenHeight = MediaQuery.of(dialogContext).size.height;
        final dialogWidth = screenWidth > 420 ? 400.0 : (screenWidth * 0.92);
        final dialogMaxHeight = screenHeight * 0.88;

        return Center(
          child: Material(
            color: Colors.transparent,
            child: Container(
              width: dialogWidth,
              constraints: BoxConstraints(maxHeight: dialogMaxHeight),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(26),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.35),
                    blurRadius: 30,
                    offset: const Offset(0, 12),
                  ),
                  BoxShadow(
                    color: const Color(0xFFBE185D).withValues(alpha: 0.20),
                    blurRadius: 20,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              clipBehavior: Clip.antiAlias,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Top Clothing Shop Banner Stack with Close Button
                    Stack(
                      children: [
                        // Fashion Imagery
                        SizedBox(
                          height: 200,
                          width: double.infinity,
                          child: Image.network(
                            'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=900&auto=format&fit=crop&q=80',
                            fit: BoxFit.cover,
                            errorBuilder: (context, error, stackTrace) => Container(
                              decoration: const BoxDecoration(
                                gradient: LinearGradient(
                                  colors: [Color(0xFF831843), Color(0xFFBE185D), Color(0xFFFB7185)],
                                  begin: Alignment.topLeft,
                                  end: Alignment.bottomRight,
                                ),
                              ),
                              child: const Center(
                                child: Icon(Icons.shopping_bag_rounded, size: 70, color: Colors.white70),
                              ),
                            ),
                          ),
                        ),

                        // Gradient Shade
                        Container(
                          height: 200,
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.topCenter,
                              end: Alignment.bottomCenter,
                              colors: [
                                Colors.black.withValues(alpha: 0.35),
                                Colors.transparent,
                                Colors.black.withValues(alpha: 0.85),
                              ],
                              stops: const [0.0, 0.45, 1.0],
                            ),
                          ),
                        ),

                        // Prominent Close Button (Top Right)
                        Positioned(
                          top: 12,
                          right: 12,
                          child: Material(
                            color: Colors.transparent,
                            child: InkWell(
                              onTap: () => Navigator.of(dialogContext).pop(),
                              borderRadius: BorderRadius.circular(20),
                              child: Container(
                                width: 36,
                                height: 36,
                                decoration: BoxDecoration(
                                  color: Colors.white.withValues(alpha: 0.95),
                                  shape: BoxShape.circle,
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withValues(alpha: 0.25),
                                      blurRadius: 8,
                                      offset: const Offset(0, 2),
                                    ),
                                  ],
                                ),
                                child: const Icon(
                                  Icons.close_rounded,
                                  color: Color(0xFF1E293B),
                                  size: 20,
                                ),
                              ),
                            ),
                          ),
                        ),

                        // Top-Left Grand Opening Badge
                        Positioned(
                          top: 14,
                          left: 14,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4.5),
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [Color(0xFFE11D48), Color(0xFFBE123C)],
                              ),
                              borderRadius: BorderRadius.circular(16),
                              boxShadow: [
                                BoxShadow(
                                  color: const Color(0xFFBE123C).withValues(alpha: 0.4),
                                  blurRadius: 8,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.stars_rounded, color: Colors.amber, size: 14),
                                SizedBox(width: 4),
                                Text(
                                  'GRAND SHOWROOM OPENING',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w900,
                                    fontSize: 9.5,
                                    letterSpacing: 0.6,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),

                        // Bottom Store Title & Location on Image
                        Positioned(
                          bottom: 12,
                          left: 14,
                          right: 14,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: const [
                              Text(
                                'Kalanikethan Silks & Fashion Mall',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 19,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.2,
                                  shadows: [
                                    Shadow(color: Colors.black87, blurRadius: 6, offset: Offset(0, 1.5)),
                                  ],
                                ),
                              ),
                              SizedBox(height: 3),
                              Row(
                                children: [
                                  Icon(Icons.location_on, color: Colors.amber, size: 13),
                                  SizedBox(width: 3),
                                  Expanded(
                                    child: Text(
                                      'Main Road, Chodavaram (Near RTC Complex)',
                                      style: TextStyle(
                                        color: Colors.white,
                                        fontSize: 11,
                                        fontWeight: FontWeight.w500,
                                        shadows: [
                                          Shadow(color: Colors.black87, blurRadius: 4, offset: Offset(0, 1)),
                                        ],
                                      ),
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),

                    // Body Details
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          // Big Discount Banner Box
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [Color(0xFFFFF1F2), Color(0xFFFFFBEB)],
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              ),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: const Color(0xFFFECDD3), width: 1.2),
                            ),
                            child: Column(
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFBE123C),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: const Text(
                                    'INAUGURAL EXCLUSIVE OFFER',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 0.5,
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 8),
                                const Text(
                                  'FLAT 50% OFF',
                                  style: TextStyle(
                                    fontSize: 26,
                                    fontWeight: FontWeight.w900,
                                    color: Color(0xFF9F1239),
                                    letterSpacing: 0.5,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                const Text(
                                  'On All Designer Sarees, Ethnic & Western Collections',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                    color: Color(0xFF4C0519),
                                  ),
                                ),
                                const SizedBox(height: 10),

                                // Promo Voucher Code Pill with Copy Action
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(12),
                                    border: Border.all(color: const Color(0xFFE2E8F0)),
                                    boxShadow: [
                                      BoxShadow(
                                        color: Colors.black.withValues(alpha: 0.03),
                                        blurRadius: 4,
                                        offset: const Offset(0, 2),
                                      ),
                                    ],
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      const Icon(Icons.confirmation_number_outlined, size: 15, color: AppConstants.primary),
                                      const SizedBox(width: 6),
                                      const Text(
                                        'CODE: ',
                                        style: TextStyle(fontSize: 11, color: AppConstants.textMuted, fontWeight: FontWeight.w500),
                                      ),
                                      const Text(
                                        'LOKIFASHION50',
                                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: AppConstants.primary, letterSpacing: 0.5),
                                      ),
                                      const SizedBox(width: 8),
                                      InkWell(
                                        onTap: () {
                                          Clipboard.setData(const ClipboardData(text: 'LOKIFASHION50'));
                                          ScaffoldMessenger.of(context).showSnackBar(
                                            const SnackBar(
                                              content: Text('Voucher code LOKIFASHION50 copied!'),
                                              backgroundColor: AppConstants.accentEmerald,
                                              duration: Duration(seconds: 2),
                                              behavior: SnackBarBehavior.floating,
                                            ),
                                          );
                                        },
                                        child: const Padding(
                                          padding: EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                                          child: Text(
                                            'COPY',
                                            style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFF0284C7)),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 12),

                          // Highlights / Collections Pills
                          Row(
                            children: [
                              Expanded(child: _buildPromoPill('👗 Pure Silk Sarees', const Color(0xFFBE185D))),
                              const SizedBox(width: 6),
                              Expanded(child: _buildPromoPill('👔 Menswear & Suits', const Color(0xFF1D4ED8))),
                              const SizedBox(width: 6),
                              Expanded(child: _buildPromoPill('👶 Kids Festive Wear', const Color(0xFFD97706))),
                            ],
                          ),
                          const SizedBox(height: 12),

                          // Free Gift & Timings Note
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEF3C7).withValues(alpha: 0.6),
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(color: const Color(0xFFFDE68A)),
                            ),
                            child: Row(
                              children: const [
                                Icon(Icons.card_giftcard_rounded, color: Color(0xFFB45309), size: 16),
                                SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    '🎁 First 100 Walk-in Customers get a Free 22K Gold Coin + ₹500 Voucher!',
                                    style: TextStyle(
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w600,
                                      color: Color(0xFF92400E),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 16),

                          // Primary Claim Button
                          ElevatedButton(
                            onPressed: () {
                              Clipboard.setData(const ClipboardData(text: 'LOKIFASHION50'));
                              Navigator.of(dialogContext).pop();
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('🎉 ₹500 Voucher Claimed! Use code LOKIFASHION50 at billing counter.'),
                                  backgroundColor: AppConstants.accentEmerald,
                                  duration: Duration(seconds: 4),
                                  behavior: SnackBarBehavior.floating,
                                ),
                              );
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppConstants.primary,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 13),
                              elevation: 3,
                              shadowColor: AppConstants.primary.withValues(alpha: 0.4),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            ),
                            child: const Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(Icons.local_mall_rounded, size: 17),
                                SizedBox(width: 6),
                                Text(
                                  'Claim ₹500 Voucher & Visit Store',
                                  style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800),
                                ),
                              ],
                            ),
                          ),

                          // Secondary Dismiss Text Button
                          Center(
                            child: TextButton(
                              onPressed: () => Navigator.of(dialogContext).pop(),
                              child: const Text(
                                'Maybe Later',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: AppConstants.textMuted,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildPromoPill(String title, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withValues(alpha: 0.25)),
      ),
      child: Text(
        title,
        textAlign: TextAlign.center,
        style: TextStyle(
          fontSize: 9.5,
          fontWeight: FontWeight.bold,
          color: color,
        ),
      ),
    );
  }

  Color _parseHexColor(dynamic hex, Color fallback) {
    if (hex == null) return fallback;
    if (hex is Color) return hex;
    try {
      String str = hex.toString().replaceAll('#', '').trim();
      if (str.length == 6) str = 'FF$str';
      return Color(int.parse(str, radix: 16));
    } catch (_) {
      return fallback;
    }
  }

  List<Color> _parseColors(dynamic colors, List<Color> fallback) {
    if (colors is List && colors.isNotEmpty) {
      final list = colors.map((c) => _parseHexColor(c, fallback.first)).toList();
      if (list.length >= 2) return list;
      if (list.length == 1) return [list.first, list.first.withOpacity(0.8)];
    }
    return fallback;
  }

  IconData _parseIcon(dynamic icon) {
    if (icon is IconData) return icon;
    final str = (icon ?? '').toString().toLowerCase();
    if (str.contains('sparkle') || str.contains('clean')) return Icons.auto_awesome;
    if (str.contains('camera') || str.contains('cctv')) return Icons.videocam_rounded;
    if (str.contains('bolt') || str.contains('electric')) return Icons.electric_bolt_rounded;
    if (str.contains('plumb') || str.contains('water')) return Icons.plumbing_rounded;
    if (str.contains('store') || str.contains('shop') || str.contains('mall')) return Icons.storefront_rounded;
    if (str.contains('sale') || str.contains('percent') || str.contains('offer')) return Icons.local_offer_rounded;
    return Icons.campaign_rounded;
  }

  void _loadData() async {
    setState(() => _loading = true);
    await _api.loadSelectedLocation();
    final cats = await _api.fetchCategories();
    final srvs = await _api.fetchServices();
    await _syncPromotions();
    if (mounted) {
      setState(() {
        _categories = cats;
        _trendingServices = srvs;
        _loading = false;
      });

      // Show Popup Promo if active on backend and not shown yet in this session
      if (!HomeScreen.hasShownLoginPromo && _popupPromo != null && _popupPromo!['active'] == true) {
        HomeScreen.hasShownLoginPromo = true;
        Future.delayed(const Duration(milliseconds: 600), () {
          if (mounted) _showClothingShopPopup(context);
        });
      }
    }
  }

  Future<void> _syncPromotions() async {
    try {
      final grouped = await _api.fetchPromotions();
      if (!mounted) return;

      final heroList = (grouped['hero'] as List<dynamic>?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
      final spotlightList = (grouped['spotlight'] as List<dynamic>?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
      final dealList = (grouped['deal'] as List<dynamic>?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];
      final popupList = (grouped['popup'] as List<dynamic>?)?.map((e) => Map<String, dynamic>.from(e)).toList() ?? [];

      setState(() {
        _promoBanners = heroList;
        _spotlightEvents = spotlightList;
        _adBanners = dealList;
        _popupPromo = popupList.isNotEmpty ? popupList.first : null;

        if (_promoBanners.isNotEmpty && _currentBannerIndex >= _promoBanners.length) {
          _currentBannerIndex = 0;
        }
        if (_spotlightEvents.isNotEmpty && _currentSpotlightIndex >= _spotlightEvents.length) {
          _currentSpotlightIndex = 0;
        }
        if (_adBanners.isNotEmpty && _currentAdIndex >= _adBanners.length) {
          _currentAdIndex = 0;
        }
      });
    } catch (_) {
      // keep existing promotions on network glitch
    }
  }

  Widget _buildDrawer(BuildContext context) {
    return Drawer(
      backgroundColor: Colors.white,
      child: Column(
        children: [
          // User Profile Header
          Container(
            width: double.infinity,
            padding: const EdgeInsets.only(top: 50, bottom: 20, left: 20, right: 20),
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFF192338), Color(0xFF28354D)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    CircleAvatar(
                      radius: 28,
                      backgroundColor: AppConstants.primary.withOpacity(0.25),
                      child: Text(
                        (_api.currentUser?['name'] != null && _api.currentUser!['name'].toString().isNotEmpty)
                            ? _api.currentUser!['name'].toString().substring(0, 1).toUpperCase()
                            : 'P',
                        style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: Colors.white),
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Flexible(
                                child: Text(
                                  _api.currentUser?['name'] ?? 'Prasad',
                                  style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: Colors.white),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              const SizedBox(width: 6),
                              const Icon(Icons.verified, color: AppConstants.accentGold, size: 16),
                            ],
                          ),
                          const SizedBox(height: 3),
                          Text(
                            _api.currentUser?['phone'] ?? '+91 98765 11111',
                            style: const TextStyle(fontSize: 12, color: Colors.white70),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            _api.currentUser?['email'] ?? 'customer@loki.com',
                            style: const TextStyle(fontSize: 11, color: Colors.white54),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Drawer Menu List Items
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(vertical: 8),
              children: [
                _buildDrawerItem(
                  icon: Icons.explore_outlined,
                  title: 'Explore Services',
                  onTap: () => Navigator.pop(context),
                ),
                _buildDrawerItem(
                  icon: Icons.receipt_long_outlined,
                  title: 'My Bookings & Orders',
                  badge: '2 Active',
                  badgeColor: AppConstants.primary,
                  onTap: () {
                    Navigator.pop(context);
                    Navigator.push(context, MaterialPageRoute(builder: (_) => const MyOrdersScreen()));
                  },
                ),
                _buildDrawerItem(
                  icon: Icons.location_on_outlined,
                  title: 'Saved Addresses',
                  onTap: () {
                    Navigator.pop(context);
                    _showLocationPicker(context);
                  },
                ),
                _buildDrawerItem(
                  icon: Icons.local_offer_outlined,
                  title: 'Offers & Coupons',
                  badge: '50% OFF',
                  badgeColor: Colors.green,
                  onTap: () {
                    Navigator.pop(context);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Use coupon code LOKI50 on checkout!')),
                    );
                  },
                ),
                const Divider(height: 20, color: Color(0xFFF1F5F9)),
                _buildDrawerItem(
                  icon: Icons.support_agent_outlined,
                  title: '24/7 Customer Support',
                  onTap: () {
                    Navigator.pop(context);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Connecting with Loki Customer Support...')),
                    );
                  },
                ),
                _buildDrawerItem(
                  icon: Icons.shield_outlined,
                  title: 'Safety & Verification FAQ',
                  onTap: () {
                    Navigator.pop(context);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('All Loki technicians are Aadhaar & police verified.')),
                    );
                  },
                ),
                _buildDrawerItem(
                  icon: Icons.settings_outlined,
                  title: 'Settings & Preferences',
                  onTap: () {
                    Navigator.pop(context);
                  },
                ),
                _buildDrawerItem(
                  icon: Icons.system_update_rounded,
                  title: 'Check for Updates',
                  badge: 'v${AppUpdateService.currentVersion}',
                  badgeColor: AppConstants.primary,
                  onTap: () {
                    Navigator.pop(context);
                    AppUpdateService.checkForUpdates(context, showNoUpdateToast: true);
                  },
                ),
                const Divider(height: 20, color: Color(0xFFF1F5F9)),
                _buildDrawerItem(
                  icon: Icons.logout_rounded,
                  title: 'Logout',
                  iconColor: Colors.red.shade400,
                  textColor: Colors.red.shade700,
                  onTap: () {
                    Navigator.pop(context);
                    _api.logout();
                    Navigator.pushAndRemoveUntil(
                      context,
                      MaterialPageRoute(builder: (_) => const LoginScreen()),
                      (r) => false,
                    );
                  },
                ),
              ],
            ),
          ),

          // Drawer Footer
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 20),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                InkWell(
                  onTap: () => AppUpdateService.checkForUpdates(context, showNoUpdateToast: true),
                  child: Text('Loki App v${AppUpdateService.currentVersion}', style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8))),
                ),
                const Text('Hyperlocal Network', style: TextStyle(fontSize: 11, color: Color(0xFF94A3B8), fontWeight: FontWeight.bold)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _showLocationPicker(BuildContext context) {
    final customController = TextEditingController(text: ApiService.selectedLocationSubtitle);
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: EdgeInsets.only(
          top: 20,
          left: 20,
          right: 20,
          bottom: MediaQuery.of(ctx).viewInsets.bottom + 24,
        ),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 44,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 16),
                  decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)),
                ),
              ),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: AppConstants.primary.withOpacity(0.12),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.location_on, color: AppConstants.primary, size: 22),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Select Delivery Location', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppConstants.secondary)),
                        Text('సర్వీస్ లేదా డెలివరీ ప్రాంతాన్ని ఎంచుకోండి', style: TextStyle(fontSize: 11, color: AppConstants.textMuted)),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 18),

              // Custom Address Input
              const Text('Enter Custom Area / Colony / Town:', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppConstants.secondary)),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: customController,
                      decoration: InputDecoration(
                        hintText: 'e.g. Chodavaram, RCM Area, Anakapalli',
                        hintStyle: const TextStyle(fontSize: 13, color: AppConstants.textDim),
                        prefixIcon: const Icon(Icons.search, size: 20, color: AppConstants.primary),
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade300)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade300)),
                        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppConstants.primary, width: 1.5)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppConstants.primary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    onPressed: () async {
                      final text = customController.text.trim();
                      if (text.isNotEmpty) {
                        final parts = text.split(',');
                        final title = parts.first.trim();
                        final sub = parts.length > 1 ? parts.sublist(1).join(',').trim() : text;
                        await _api.saveSelectedLocation(title, sub);
                        if (mounted) setState(() {});
                        Navigator.pop(ctx);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Location updated to: $title'), backgroundColor: AppConstants.secondary),
                        );
                      }
                    },
                    child: const Text('Save', style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
              const SizedBox(height: 20),

              const Text('Quick Select Nearby Towns:', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppConstants.textMuted)),
              const SizedBox(height: 10),

              _buildLocationTile(
                ctx,
                title: 'Chodavaram, Anakapalli',
                subtitle: 'Station Road / Near RTC Bus Complex',
                isCurrent: ApiService.selectedLocationTitle.contains('Chodavaram'),
              ),
              _buildLocationTile(
                ctx,
                title: 'RCM Church Area, Chodavaram',
                subtitle: 'RCM Street / Main Market Road',
                isCurrent: ApiService.selectedLocationTitle.contains('RCM'),
              ),
              _buildLocationTile(
                ctx,
                title: 'Anakapalli Town',
                subtitle: 'Ring Road / RTC Bus Stand / Gandhi Statue',
                isCurrent: ApiService.selectedLocationTitle.contains('Anakapalli') && !ApiService.selectedLocationTitle.contains('Chodavaram'),
              ),
              _buildLocationTile(
                ctx,
                title: 'Visakhapatnam City',
                subtitle: 'Gajuwaka / Dwaraka Nagar / MVP Colony',
                isCurrent: ApiService.selectedLocationTitle.contains('Visakhapatnam'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLocationTile(BuildContext ctx, {required String title, required String subtitle, required bool isCurrent}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      decoration: BoxDecoration(
        color: isCurrent ? AppConstants.primary.withOpacity(0.08) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isCurrent ? AppConstants.primary : Colors.grey.shade200,
          width: isCurrent ? 1.5 : 1,
        ),
      ),
      child: ListTile(
        leading: Icon(
          isCurrent ? Icons.check_circle : Icons.location_city_rounded,
          color: isCurrent ? AppConstants.primary : AppConstants.textMuted,
        ),
        title: Text(title, style: TextStyle(fontWeight: isCurrent ? FontWeight.bold : FontWeight.w600, fontSize: 13, color: AppConstants.secondary)),
        subtitle: Text(subtitle, style: const TextStyle(fontSize: 11, color: AppConstants.textMuted)),
        trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 13, color: AppConstants.textDim),
        onTap: () async {
          await _api.saveSelectedLocation(title, subtitle);
          if (mounted) setState(() {});
          Navigator.pop(ctx);
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Location updated to: $title'), backgroundColor: AppConstants.secondary),
          );
        },
      ),
    );
  }

  Widget _buildDrawerItem({
    required IconData icon,
    required String title,
    required VoidCallback onTap,
    String? badge,
    Color? badgeColor,
    Color? iconColor,
    Color? textColor,
  }) {
    return ListTile(
      leading: Icon(icon, color: iconColor ?? const Color(0xFF64748B), size: 22),
      title: Text(
        title,
        style: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w600,
          color: textColor ?? const Color(0xFF192338),
        ),
      ),
      trailing: badge != null
          ? Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(
                color: (badgeColor ?? AppConstants.primary).withOpacity(0.12),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                badge,
                style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: badgeColor ?? AppConstants.primary),
              ),
            )
          : const Icon(Icons.arrow_forward_ios_rounded, size: 12, color: Color(0xFFCBD5E1)),
      onTap: onTap,
      dense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 2),
    );
  }

  Widget _buildScrollingBanners() {
    if (_promoBanners.isEmpty) return const SizedBox.shrink();

    return Column(
      children: [
        SizedBox(
          height: 155,
          child: PageView.builder(
            controller: _bannerController,
            itemCount: _promoBanners.length,
            onPageChanged: (idx) => setState(() => _currentBannerIndex = idx),
            itemBuilder: (ctx, idx) {
              final b = _promoBanners[idx];
              final imgUrl = (b['imageUrl'] ?? '').toString().trim();
              final colors = _parseColors(b['colors'], const [Color(0xFF1E293B), Color(0xFF334155), Color(0xFF475569)]);

              return Container(
                margin: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(18),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.08),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(18),
                  child: imgUrl.isNotEmpty
                      ? Image.network(
                          imgUrl,
                          fit: BoxFit.cover,
                          width: double.infinity,
                          height: double.infinity,
                          errorBuilder: (_, __, ___) => Container(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: colors,
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              ),
                            ),
                            child: const Center(
                              child: Icon(Icons.image_not_supported_rounded, color: Colors.white54, size: 36),
                            ),
                          ),
                        )
                      : Container(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: colors,
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                          ),
                        ),
                ),
              );
            },
          ),
        ),
        if (_promoBanners.length > 1) ...[
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(
              _promoBanners.length,
              (idx) => AnimatedContainer(
                duration: const Duration(milliseconds: 300),
                margin: const EdgeInsets.symmetric(horizontal: 3),
                width: _currentBannerIndex == idx ? 18 : 6,
                height: 6,
                decoration: BoxDecoration(
                  color: _currentBannerIndex == idx ? AppConstants.primary : const Color(0xFFCBD5E1),
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildAdScrollingBanners() {
    if (_adBanners.isEmpty) return const SizedBox.shrink();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Row(
              children: [
                Icon(Icons.campaign_rounded, color: AppConstants.primary, size: 20),
                SizedBox(width: 6),
                Text(
                  'Exclusive Deals & Offers',
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: AppConstants.secondary),
                ),
              ],
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(
                color: AppConstants.primary.withOpacity(0.08),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Text(
                'Sponsored Ads',
                style: TextStyle(fontSize: 10, color: AppConstants.primary, fontWeight: FontWeight.w700),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 195,
          child: PageView.builder(
            controller: _adBannerController,
            itemCount: _adBanners.length,
            onPageChanged: (idx) => setState(() => _currentAdIndex = idx),
            itemBuilder: (ctx, idx) {
              final ad = _adBanners[idx];
              final imgUrl = (ad['imageUrl'] ?? '').toString().trim();
              final colors = _parseColors(ad['colors'], const [Color(0xFF1E293B), Color(0xFF334155)]);

              return Container(
                margin: const EdgeInsets.symmetric(horizontal: 5, vertical: 4),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.08),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(20),
                  child: imgUrl.isNotEmpty
                      ? Image.network(
                          imgUrl,
                          fit: BoxFit.cover,
                          width: double.infinity,
                          height: double.infinity,
                          errorBuilder: (_, __, ___) => Container(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: colors,
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              ),
                            ),
                            child: const Center(
                              child: Icon(Icons.image_not_supported_rounded, color: Colors.white54, size: 36),
                            ),
                          ),
                        )
                      : Container(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: colors,
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                          ),
                        ),
                ),
              );
            },
          ),
        ),
        if (_adBanners.length > 1) ...[
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(
              _adBanners.length,
              (idx) => AnimatedContainer(
                duration: const Duration(milliseconds: 300),
                margin: const EdgeInsets.symmetric(horizontal: 3),
                width: _currentAdIndex == idx ? 18 : 6,
                height: 5,
                decoration: BoxDecoration(
                  color: _currentAdIndex == idx ? AppConstants.primary : const Color(0xFFCBD5E1),
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildCategoryIconCard(ServiceCategory cat) {
    Widget iconWidget;

    // 1. Dynamic admin-uploaded iconUrl has highest priority
    if (cat.iconUrl != null && cat.iconUrl!.isNotEmpty) {
      if (cat.iconUrl!.startsWith('http://') || cat.iconUrl!.startsWith('https://')) {
        iconWidget = Image.network(
          cat.iconUrl!,
          fit: BoxFit.contain,
          errorBuilder: (_, __, ___) => _getCategoryFallbackWidget(cat),
        );
      } else if (cat.iconUrl!.startsWith('assets/')) {
        iconWidget = Image.asset(
          cat.iconUrl!,
          fit: BoxFit.contain,
          errorBuilder: (_, __, ___) => _getCategoryFallbackWidget(cat),
        );
      } else {
        iconWidget = _getCategoryFallbackWidget(cat);
      }
    } else {
      iconWidget = _getCategoryFallbackWidget(cat);
    }

    return Container(
      width: 54,
      height: 54,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      padding: const EdgeInsets.all(7),
      alignment: Alignment.center,
      child: iconWidget,
    );
  }

  Widget _getCategoryFallbackWidget(ServiceCategory cat) {
    final isPlumbing = cat.id == 'cat_plumbing' || cat.name.toLowerCase().contains('plumb');
    final isElectrician = cat.id == 'cat_electrical' || cat.name.toLowerCase().contains('electr');
    final isDelivery = cat.id == 'cat_delivery' || cat.name.toLowerCase().contains('deliver');
    final isMechanic = cat.id == 'cat_mechanic' || cat.name.toLowerCase().contains('mechanic');
    final isShop = cat.id == 'cat_shops' || cat.name.toLowerCase().contains('shop') || cat.name.toLowerCase().contains('kirana');
    final isCleaning = cat.id == 'cat_cleaning' || cat.name.toLowerCase().contains('clean');
    final isAppliance = cat.id == 'cat_appliances' || cat.name.toLowerCase().contains('appliance');
    final isCable = cat.id == 'cat_bd22116b' || cat.name.toLowerCase().contains('cable');
    final isLeaseRental = cat.id == 'cat_ab5c5cd1' || cat.name.toLowerCase().contains('lease') || cat.name.toLowerCase().contains('rent');
    final isBuySell = cat.id == 'cat_buy_sell' || cat.name.toLowerCase().contains('buy') || cat.name.toLowerCase().contains('resale');
    final isEducation = cat.id == 'cat_education' || cat.name.toLowerCase().contains('school') || cat.name.toLowerCase().contains('college') || cat.name.toLowerCase().contains('education');
    final isJobs = cat.id == 'cat_jobs' || cat.name.toLowerCase().contains('job') || cat.name.toLowerCase().contains('vacanc');
    final isPhotography = cat.id == 'cat_photography' || cat.name.toLowerCase().contains('photo') || cat.name.toLowerCase().contains('camera');

    if (isPlumbing) {
      return Image.asset(
        'assets/images/plumbing_tap.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.plumbing, color: cat.color, size: 26),
      );
    } else if (isElectrician) {
      return Image.asset(
        'assets/images/electrician_bolt.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.bolt, color: cat.color, size: 26),
      );
    } else if (isDelivery) {
      return Image.asset(
        'assets/images/instant_delivery.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.delivery_dining, color: cat.color, size: 26),
      );
    } else if (isMechanic) {
      return Image.asset(
        'assets/images/mechanic_tools.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.build, color: cat.color, size: 26),
      );
    } else if (isShop) {
      return Image.asset(
        'assets/images/local_shop.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.storefront, color: cat.color, size: 26),
      );
    } else if (isCleaning) {
      return Image.asset(
        'assets/images/deep_cleaning.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.cleaning_services, color: cat.color, size: 26),
      );
    } else if (isAppliance) {
      return Image.asset(
        'assets/images/appliance_repairs.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.tv, color: cat.color, size: 26),
      );
    } else if (isCable) {
      return Image.asset(
        'assets/images/cable_technicians.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.router, color: cat.color, size: 26),
      );
    } else if (isLeaseRental) {
      return Image.asset(
        'assets/images/lease_rental.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Icon(Icons.apartment, color: cat.color, size: 26),
      );
    } else if (isBuySell) {
      return const Icon(Icons.handshake_rounded, color: Color(0xFF059669), size: 28);
    } else if (isEducation) {
      return const Icon(Icons.school_rounded, color: Color(0xFF2563EB), size: 28);
    } else if (isJobs) {
      return const Icon(Icons.work_rounded, color: Color(0xFF0D9488), size: 28);
    } else if (isPhotography) {
      return const Icon(Icons.camera_alt_rounded, color: Color(0xFF8B5CF6), size: 28);
    } else {
      return Icon(cat.getIconData(), color: cat.color, size: 26);
    }
  }

  Widget _buildSuperAppPillarsGrid() {
    // Find matching categories
    ServiceCategory? shopCat;
    ServiceCategory? rentalCat;
    ServiceCategory? buySellCat;
    ServiceCategory? educationCat;
    ServiceCategory? jobsCat;
    ServiceCategory? deliveryCat;

    for (final c in _categories) {
      if (shopCat == null && (c.businessType == 'shop' || c.id == 'cat_shops' || c.name.toLowerCase().contains('shop'))) {
        shopCat = c;
      } else if (rentalCat == null && (c.businessType == 'rental' || c.id == 'cat_ab5c5cd1' || c.name.toLowerCase().contains('rent') || c.name.toLowerCase().contains('lease'))) {
        rentalCat = c;
      } else if (buySellCat == null && (c.businessType == 'buy_sell' || c.id == 'cat_buy_sell' || c.name.toLowerCase().contains('buy') || c.name.toLowerCase().contains('resale'))) {
        buySellCat = c;
      } else if (educationCat == null && (c.businessType == 'education' || c.id == 'cat_education' || c.name.toLowerCase().contains('school') || c.name.toLowerCase().contains('college'))) {
        educationCat = c;
      } else if (jobsCat == null && (c.businessType == 'jobs' || c.id == 'cat_jobs' || c.name.toLowerCase().contains('job'))) {
        jobsCat = c;
      } else if (deliveryCat == null && (c.id == 'cat_delivery' || c.name.toLowerCase().contains('deliver'))) {
        deliveryCat = c;
      }
    }

    final pillars = [
      {
        'title': 'Home & Expert\nServices',
        'subtitle': 'ప్లంబర్, స్టూడియో & మోర్',
        'icon': 'plumbing_tap.png',
        'fallbackIcon': Icons.handyman_rounded,
        'color': const Color(0xFF2563EB),
        'badge': '8+ సేవలు',
        'onTap': () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => ServicesHubScreen(initialCategories: _categories),
            ),
          );
        },
      },
      {
        'title': 'Local Shops\n& Kirana',
        'subtitle': 'కిరాణా & సూపర్ మార్కెట్',
        'icon': 'local_shop.png',
        'fallbackIcon': Icons.storefront_rounded,
        'color': const Color(0xFFEA580C),
        'badge': null,
        'onTap': () {
          if (shopCat != null) {
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => ShopMarketplaceScreen(category: shopCat!)),
            );
          }
        },
      },
      {
        'title': 'Lease &\nRental',
        'subtitle': 'ఇళ్ళు, స్థలాలు & కార్లు',
        'icon': 'lease_rental.png',
        'fallbackIcon': Icons.apartment_rounded,
        'color': const Color(0xFF7C3AED),
        'badge': null,
        'onTap': () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const RentalMarketplaceScreen()),
          );
        },
      },
      {
        'title': 'Buy & Sell\n(Resale)',
        'subtitle': 'సెకండ్ హ్యాండ్ బైక్స్, ఫోన్లు',
        'icon': null,
        'fallbackIcon': Icons.handshake_rounded,
        'color': const Color(0xFF059669),
        'badge': null,
        'onTap': () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const BuySellScreen()),
          );
        },
      },
      {
        'title': 'Colleges &\nSchools',
        'subtitle': 'అడ్మిషన్లు & విద్యా సంస్థలు',
        'icon': null,
        'fallbackIcon': Icons.school_rounded,
        'color': const Color(0xFF1D4ED8),
        'badge': null,
        'onTap': () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const InstitutesListScreen()),
          );
        },
      },
      {
        'title': 'Local Jobs &\nVacancies',
        'subtitle': 'స్టాఫ్ హైరింగ్ & జాబ్స్',
        'icon': null,
        'fallbackIcon': Icons.work_rounded,
        'color': const Color(0xFF0D9488),
        'badge': 'Urgent',
        'onTap': () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const JobsListScreen()),
          );
        },
      },
      {
        'title': 'Instant\nDelivery',
        'subtitle': '30-నిమిషాల పార్శిల్',
        'icon': 'instant_delivery.png',
        'fallbackIcon': Icons.delivery_dining_rounded,
        'color': const Color(0xFFDC2626),
        'badge': null,
        'onTap': () {
          if (deliveryCat != null) {
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => CategoryDetailScreen(category: deliveryCat!)),
            );
          } else {
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const QuickRequestScreen()),
            );
          }
        },
      },
      {
        'title': 'Emergency\nQuick Alert',
        'subtitle': 'శీఘ్ర సర్వీస్ రిక్వెస్ట్',
        'icon': null,
        'fallbackIcon': Icons.flash_on_rounded,
        'color': const Color(0xFFD97706),
        'badge': 'Fast',
        'onTap': () {
          Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const QuickRequestScreen()),
          );
        },
      },
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        mainAxisSpacing: 12,
        crossAxisSpacing: 8,
        childAspectRatio: 0.78,
      ),
      itemCount: pillars.length,
      itemBuilder: (ctx, idx) {
        final p = pillars[idx];
        final title = p['title'] as String;
        final icon = p['icon'] as String?;
        final fallbackIcon = p['fallbackIcon'] as IconData;
        final color = p['color'] as Color;
        final badge = p['badge'] as String?;
        final onTap = p['onTap'] as VoidCallback;

        return InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Column(
            children: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  Container(
                    width: 58,
                    height: 58,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
                      boxShadow: [
                        BoxShadow(
                          color: color.withOpacity(0.08),
                          blurRadius: 8,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    padding: const EdgeInsets.all(9),
                    alignment: Alignment.center,
                    child: icon != null
                        ? Image.asset(
                            'assets/images/$icon',
                            fit: BoxFit.contain,
                            errorBuilder: (_, __, ___) => Icon(fallbackIcon, color: color, size: 28),
                          )
                        : Icon(fallbackIcon, color: color, size: 28),
                  ),
                  if (badge != null)
                    Positioned(
                      top: -4,
                      right: -4,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
                        decoration: BoxDecoration(
                          color: color,
                          borderRadius: BorderRadius.circular(8),
                          boxShadow: [
                            BoxShadow(
                              color: color.withOpacity(0.4),
                              blurRadius: 4,
                              offset: const Offset(0, 1),
                            ),
                          ],
                        ),
                        child: Text(
                          badge,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 8.5,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 6),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 1),
                child: Text(
                  title,
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF1E293B),
                    height: 1.15,
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildQuickTechniciansRow() {
    final serviceCats = _categories.where((c) {
      if (c.businessType == 'shop' ||
          c.businessType == 'rental' ||
          c.businessType == 'buy_sell' ||
          c.businessType == 'education' ||
          c.businessType == 'jobs' ||
          c.id == 'cat_delivery') {
        return false;
      }
      return true;
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Row(
              children: [
                Icon(Icons.flash_on_rounded, color: Color(0xFFEA580C), size: 18),
                SizedBox(width: 5),
                Text(
                  'Quick Technicians & Experts',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF1E293B),
                  ),
                ),
              ],
            ),
            InkWell(
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => ServicesHubScreen(initialCategories: _categories),
                  ),
                );
              },
              child: const Text(
                'View All (8+) ➔',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: AppConstants.primary,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        SizedBox(
          height: 82,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: serviceCats.length + 1,
            separatorBuilder: (_, __) => const SizedBox(width: 10),
            itemBuilder: (ctx, idx) {
              if (idx == serviceCats.length) {
                return InkWell(
                  onTap: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ServicesHubScreen(initialCategories: _categories),
                      ),
                    );
                  },
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    width: 82,
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
                    decoration: BoxDecoration(
                      color: AppConstants.primary.withOpacity(0.06),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppConstants.primary.withOpacity(0.2)),
                    ),
                    child: const Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.apps_rounded, color: AppConstants.primary, size: 24),
                        SizedBox(height: 5),
                        Text(
                          'View All\n8+ Services',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: AppConstants.primary,
                            height: 1.15,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }

              final cat = serviceCats[idx];
              return InkWell(
                onTap: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => CategoryDetailScreen(category: cat),
                    ),
                  );
                },
                borderRadius: BorderRadius.circular(14),
                child: Container(
                  width: 82,
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.02),
                        blurRadius: 4,
                        offset: const Offset(0, 1),
                      ),
                    ],
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      SizedBox(
                        width: 32,
                        height: 32,
                        child: FittedBox(
                          fit: BoxFit.contain,
                          child: _getCategoryFallbackWidget(cat),
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        cat.name.split(' ').first,
                        textAlign: TextAlign.center,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF334155),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildSpotlightBillboard() {
    if (_spotlightEvents.isEmpty) return const SizedBox.shrink();
    if (_currentSpotlightIndex >= _spotlightEvents.length) {
      _currentSpotlightIndex = 0;
    }
    final event = _spotlightEvents[_currentSpotlightIndex];
    final imgUrl = (event['imageUrl'] ?? '').toString().trim();
    final colors = _parseColors(event['colors'], const [Color(0xFF1E293B), Color(0xFF334155), Color(0xFF475569)]);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Header with Pulsing Live Indicator
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Row(
              children: [
                Icon(Icons.stars_rounded, color: AppConstants.accentGold, size: 22),
                SizedBox(width: 6),
                Text(
                  'Local Spotlight & Grand Openings',
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: AppConstants.secondary),
                ),
              ],
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
              decoration: BoxDecoration(
                color: AppConstants.accentEmerald.withOpacity(0.12),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppConstants.accentEmerald.withOpacity(0.3)),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.circle, color: AppConstants.accentEmerald, size: 7),
                  SizedBox(width: 4),
                  Text(
                    'LIVE TODAY',
                    style: TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w900,
                      color: AppConstants.accentEmerald,
                      letterSpacing: 0.5,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        // Single Large Card with AnimatedSwitcher for Photos
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 700),
          switchInCurve: Curves.easeInOut,
          switchOutCurve: Curves.easeInOut,
          transitionBuilder: (child, animation) {
            return FadeTransition(
              opacity: animation,
              child: child,
            );
          },
          child: Container(
            key: ValueKey<int>(_currentSpotlightIndex),
            width: double.infinity,
            height: 250,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.12),
                  blurRadius: 16,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            clipBehavior: Clip.antiAlias,
            child: imgUrl.isNotEmpty
                ? Image.network(
                    imgUrl,
                    fit: BoxFit.cover,
                    width: double.infinity,
                    height: double.infinity,
                    errorBuilder: (_, __, ___) => Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: colors,
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                      ),
                      child: const Center(
                        child: Icon(Icons.image_not_supported_rounded, color: Colors.white54, size: 40),
                      ),
                    ),
                  )
                : Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: colors,
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                    ),
                  ),
          ),
        ),
        if (_spotlightEvents.length > 1) ...[
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(
              _spotlightEvents.length,
              (idx) => AnimatedContainer(
                duration: const Duration(milliseconds: 300),
                margin: const EdgeInsets.symmetric(horizontal: 3),
                width: _currentSpotlightIndex == idx ? 18 : 6,
                height: 5,
                decoration: BoxDecoration(
                  color: _currentSpotlightIndex == idx ? AppConstants.primary : const Color(0xFFCBD5E1),
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppConstants.backgroundLight,
      drawer: _buildDrawer(context),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        titleSpacing: 0,
        leading: Builder(
          builder: (ctx) => IconButton(
            icon: const Icon(Icons.menu_rounded, color: AppConstants.secondary, size: 26),
            tooltip: 'Open Menu',
            onPressed: () => Scaffold.of(ctx).openDrawer(),
          ),
        ),
        title: Row(
          children: [
            Image.asset(
              AppConstants.logoAsset,
              height: 28,
              fit: BoxFit.contain,
              errorBuilder: (_, __, ___) => Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(color: AppConstants.primary, borderRadius: BorderRadius.circular(6)),
                child: const Icon(Icons.flash_on_rounded, color: Colors.white, size: 18),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: InkWell(
                onTap: () => _showLocationPicker(context),
                borderRadius: BorderRadius.circular(8),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 2),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.location_on, color: AppConstants.primary, size: 15),
                          const SizedBox(width: 3),
                          Flexible(
                            child: Text(
                              ApiService.selectedLocationTitle,
                              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: AppConstants.secondary),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 2),
                          Icon(Icons.keyboard_arrow_down, color: Colors.grey.shade600, size: 16),
                        ],
                      ),
                      Text(
                        ApiService.selectedLocationSubtitle.isNotEmpty
                            ? ApiService.selectedLocationSubtitle
                            : 'Select delivery location',
                        style: const TextStyle(fontSize: 11, color: AppConstants.textMuted),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 14),
            child: ValueListenableBuilder<int>(
              valueListenable: CustomerNotificationService().unreadCountNotifier,
              builder: (context, unreadCount, child) {
                return Stack(
                  clipBehavior: Clip.none,
                  alignment: Alignment.center,
                  children: [
                    InkWell(
                      borderRadius: BorderRadius.circular(20),
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const NotificationsScreen()),
                        );
                      },
                      child: CircleAvatar(
                        radius: 18,
                        backgroundColor: AppConstants.primary.withOpacity(0.1),
                        child: const Icon(Icons.notifications_none, color: AppConstants.primary, size: 20),
                      ),
                    ),
                    if (unreadCount > 0)
                      Positioned(
                        top: 2,
                        right: 2,
                        child: Container(
                          padding: const EdgeInsets.all(4),
                          decoration: const BoxDecoration(
                            color: Colors.redAccent,
                            shape: BoxShape.circle,
                          ),
                          constraints: const BoxConstraints(
                            minWidth: 16,
                            minHeight: 16,
                          ),
                          child: Text(
                            unreadCount > 9 ? '9+' : unreadCount.toString(),
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 9,
                              fontWeight: FontWeight.bold,
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ),
                      ),
                  ],
                );
              },
            ),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: () async => _loadData(),
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // 1. TOP SCROLLING BANNER CAROUSEL (Above Search Bar)
                    _buildScrollingBanners(),

                    const SizedBox(height: 14),

                    // 2. SMART SEARCH BAR (Tap opens SmartSearchScreen with live filters & history)
                    InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const SmartSearchScreen()),
                        );
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: Colors.grey.shade200),
                          boxShadow: [
                            BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 3))
                          ],
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.search, color: AppConstants.primary, size: 21),
                            const SizedBox(width: 10),
                            const Expanded(
                              child: Text(
                                'Search plumber, electrician, delivery, mechanic...',
                                style: TextStyle(color: AppConstants.textDim, fontSize: 13),
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.all(5),
                              decoration: BoxDecoration(
                                color: AppConstants.primary.withOpacity(0.08),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.mic, color: AppConstants.primary, size: 17),
                            ),
                          ],
                        ),
                      ),
                    ),

                    const SizedBox(height: 18),

                    // Quick Service Request Banner (Category -> Sub -> Child -> Problem Description)
                    InkWell(
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => const QuickRequestScreen()),
                        );
                      },
                      borderRadius: BorderRadius.circular(16),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [Color(0xFFDE4915), Color(0xFFB8350B)],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(16),
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFFDE4915).withOpacity(0.3),
                              blurRadius: 10,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 44,
                              height: 44,
                              decoration: BoxDecoration(
                                color: Colors.white.withOpacity(0.2),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Icon(Icons.flash_on_rounded, color: Colors.white, size: 26),
                            ),
                            const SizedBox(width: 14),
                            const Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '⚡ Quick Service Request',
                                    style: TextStyle(fontWeight: FontWeight.w900, color: Colors.white, fontSize: 14),
                                  ),
                                  SizedBox(height: 2),
                                  Text(
                                    'Select category, describe problem & alert nearby experts',
                                    style: TextStyle(color: Colors.white70, fontSize: 11),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: const Text(
                                'Book Now ➔',
                                style: TextStyle(color: Color(0xFFDE4915), fontWeight: FontWeight.bold, fontSize: 11),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                    const SizedBox(height: 20),

                    // 3. Super-App Pillars & Verticals Section
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Explore Loki Verticals',
                              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: AppConstants.secondary),
                            ),
                            SizedBox(height: 2),
                            Text(
                              'స్థానిక సేవలు, మార్కెట్ & వ్యాపార విభాగాలు',
                              style: TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                            ),
                          ],
                        ),
                        InkWell(
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => ServicesHubScreen(initialCategories: _categories),
                              ),
                            );
                          },
                          borderRadius: BorderRadius.circular(20),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: AppConstants.primary.withOpacity(0.08),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  'All Services',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: AppConstants.primary,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                                SizedBox(width: 3),
                                Icon(
                                  Icons.arrow_forward_rounded,
                                  size: 14,
                                  color: AppConstants.primary,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // Grid of 8 Core Pillars (4 Columns x 2 Rows)
                    _buildSuperAppPillarsGrid(),

                    const SizedBox(height: 20),

                    // Horizontal Quick-Access Row for Frequent Technician Trades (Plumbing, Electrician, Photo Studio, etc.)
                    _buildQuickTechniciansRow(),

                    const SizedBox(height: 24),

                    // Featured Local Spotlight / Grand Opening Billboard (Single Big Card with Auto-Changing Photos & Text)
                    _buildSpotlightBillboard(),

                    const SizedBox(height: 24),

                    // Ads & Deals Scrolling Banners Carousel (As requested: Replaces list of fixes)
                    _buildAdScrollingBanners(),

                    const SizedBox(height: 24),
                  ],
                ),
              ),
            ),
    );
  }
}
