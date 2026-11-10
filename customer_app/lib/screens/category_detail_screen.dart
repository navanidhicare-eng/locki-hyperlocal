import 'dart:convert';
import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../models/category_model.dart';
import '../services/api_service.dart';
import 'coming_soon_screen.dart';
import 'quick_request_screen.dart';
import 'technician_detail_screen.dart';
import 'rental_marketplace_screen.dart';

class CategoryDetailScreen extends StatefulWidget {
  final ServiceCategory category;

  const CategoryDetailScreen({Key? key, required this.category}) : super(key: key);

  @override
  State<CategoryDetailScreen> createState() => _CategoryDetailScreenState();
}

class _CategoryDetailScreenState extends State<CategoryDetailScreen> {
  final ApiService _api = ApiService();
  List<Map<String, dynamic>> _providers = [];
  bool _loading = true;
  Map<String, dynamic>? _selectedSubCategory;

  @override
  void initState() {
    super.initState();
    _loadSpecialists();
  }

  Future<void> _loadSpecialists() async {
    setState(() => _loading = true);
    final list = await _api.fetchProvidersByCategory(widget.category.id, mandal: 'Chodavaram');
    if (!mounted) return;
    setState(() {
      _providers = list;
      _loading = false;
    });
  }

  void _showDirectCallDialog(Map<String, dynamic> provider) {
    final phone = provider['phone']?.toString() ?? '9010737882';
    final name = provider['name']?.toString() ?? 'Specialist';
    final shop = provider['shopName']?.toString();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: const Color(0xFFDCFCE7),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.phone_in_talk_rounded, color: Color(0xFF15803D), size: 22),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Call Specialist', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                  Text(name, style: const TextStyle(fontSize: 13, color: Color(0xFF64748B))),
                ],
              ),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (shop != null && shop.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Text('Shop: $shop', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF334155))),
              ),
            const Text(
              'Speak directly with the verified specialist to discuss your issue, visit timing, and service requirements:',
              style: TextStyle(fontSize: 12, color: Color(0xFF475569)),
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFFCBD5E1)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.call, color: AppConstants.primary, size: 20),
                      const SizedBox(width: 10),
                      Text(
                        '+91 $phone',
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Color(0xFF0F172A), letterSpacing: 0.5),
                      ),
                    ],
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: const Color(0xFFDCFCE7), borderRadius: BorderRadius.circular(6)),
                    child: const Text('Verified', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF166534))),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Close', style: TextStyle(color: Color(0xFF64748B))),
          ),
          ElevatedButton.icon(
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => QuickRequestScreen(
                    preselectedCategory: widget.category,
                    preselectedSubCategory: _selectedSubCategory,
                    preselectedProvider: provider,
                  ),
                ),
              );
            },
            icon: const Icon(Icons.flash_on_rounded, size: 16),
            label: const Text('Book Directly', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppConstants.primary,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        appBar: AppBar(
          title: Text(widget.category.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          backgroundColor: Colors.white,
          foregroundColor: AppConstants.secondary,
          elevation: 0.5,
        ),
        body: const Center(child: CircularProgressIndicator(color: AppConstants.primary)),
      );
    }

    // Special redirect for Lease & Rental marketplace
    final isLeaseRental = widget.category.id == 'cat_ab5c5cd1' ||
        widget.category.name.toLowerCase().contains('lease') ||
        widget.category.name.toLowerCase().contains('rent');
    if (isLeaseRental) {
      return const RentalMarketplaceScreen();
    }

    // Only redirect to Coming Soon if BOTH providers and subcategories are empty
    if (_providers.isEmpty && widget.category.subCategories.isEmpty) {
      return ComingSoonScreen(category: widget.category);
    }

    final filteredProviders = _selectedSubCategory == null
        ? _providers
        : _providers.where((p) {
            final subId = p['subCategoryId']?.toString();
            final subName = p['subCategoryName']?.toString().toLowerCase();
            final targetId = _selectedSubCategory!['id']?.toString();
            final targetName = _selectedSubCategory!['name']?.toString().toLowerCase();

            if (subId != null && targetId != null && subId == targetId) return true;
            if (subName != null && targetName != null && (subName.contains(targetName) || targetName.contains(subName))) return true;
            return false;
          }).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(widget.category.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.secondary,
        elevation: 0.5,
        actions: [
          IconButton(
            icon: const Icon(Icons.flash_on_rounded, color: AppConstants.primary),
            tooltip: 'Quick Request',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => QuickRequestScreen(
                    preselectedCategory: widget.category,
                    preselectedSubCategory: _selectedSubCategory,
                  ),
                ),
              );
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadSpecialists,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // 1. Category Header Info Card
            _buildCategoryBanner(),

            const SizedBox(height: 18),

            // 2. Sub-Categories Section (Displayed as Icons Grid)
            if (widget.category.subCategories.isNotEmpty) ...[
              _buildSubCategoriesSection(),
              const SizedBox(height: 20),
            ],

            // 3. Child Services / Packages List if a Sub-Category is selected
            if (_selectedSubCategory != null &&
                _selectedSubCategory!['childCategories'] != null &&
                (_selectedSubCategory!['childCategories'] as List).isNotEmpty) ...[
              _buildChildServicesSection(),
              const SizedBox(height: 20),
            ],

            // 4. Quick Request CTA Banner
            _buildQuickRequestBanner(),

            const SizedBox(height: 20),

            // 5. Verified Specialists Section
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Text(
                      'Verified Specialists (${filteredProviders.length})',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: AppConstants.secondary,
                      ),
                    ),
                    if (_selectedSubCategory != null) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppConstants.primary.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          _selectedSubCategory!['name'] ?? '',
                          style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: AppConstants.primary),
                        ),
                      ),
                    ],
                  ],
                ),
                if (_providers.isNotEmpty)
                  const Text(
                    'Tap to view/call',
                    style: TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                  ),
              ],
            ),

            const SizedBox(height: 12),

            // 6. Specialists List or Empty State
            if (filteredProviders.isNotEmpty)
              ...filteredProviders.map((p) => _buildCleanSpecialistCard(p))
            else
              _buildNoSpecialistsCard(),

            const SizedBox(height: 30),
          ],
        ),
      ),
    );
  }

  Widget _buildCategoryBanner() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              color: widget.category.color.withOpacity(0.12),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Icon(widget.category.getIconData(), color: widget.category.color, size: 28),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      widget.category.name,
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppConstants.secondary),
                    ),
                    const SizedBox(width: 6),
                    const Icon(Icons.verified, size: 16, color: Color(0xFF2563EB)),
                  ],
                ),
                const SizedBox(height: 3),
                Text(
                  widget.category.description.isNotEmpty
                      ? widget.category.description
                      : 'Verified local technicians & experts available at your doorstep in Anakapalli & Chodavaram',
                  style: const TextStyle(fontSize: 11.5, color: Color(0xFF64748B), height: 1.3),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSubCategoriesSection() {
    final subs = widget.category.subCategories;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: [
                const Icon(Icons.grid_view_rounded, size: 17, color: AppConstants.primary),
                const SizedBox(width: 6),
                Text(
                  'Sub-Categories (${subs.length})',
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                    color: AppConstants.secondary,
                  ),
                ),
              ],
            ),
            if (_selectedSubCategory != null)
              InkWell(
                onTap: () => setState(() => _selectedSubCategory = null),
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.close, size: 13, color: AppConstants.primary),
                      SizedBox(width: 3),
                      Text('Show All', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: AppConstants.primary)),
                    ],
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 4),
        const Text(
          'Tap any sub-category to view services, packages & specialists',
          style: TextStyle(fontSize: 11.5, color: Color(0xFF64748B)),
        ),
        const SizedBox(height: 14),

        // Sub-Categories Icons Grid (4 Columns)
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 4,
            mainAxisSpacing: 10,
            crossAxisSpacing: 8,
            childAspectRatio: 0.82,
          ),
          itemCount: subs.length,
          itemBuilder: (ctx, idx) => _buildSubCategoryCard(subs[idx]),
        ),
      ],
    );
  }

  Widget _buildSubCategoryCard(Map<String, dynamic> sub) {
    final isSelected = _selectedSubCategory != null && _selectedSubCategory!['id'] == sub['id'];
    final subName = sub['name']?.toString() ?? 'Sub-Category';
    final childList = (sub['childCategories'] as List?) ?? [];
    final childCount = childList.length;

    return InkWell(
      onTap: () {
        setState(() {
          if (_selectedSubCategory != null && _selectedSubCategory!['id'] == sub['id']) {
            _selectedSubCategory = null;
          } else {
            _selectedSubCategory = sub;
          }
        });
      },
      borderRadius: BorderRadius.circular(16),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Elevated Square Icon Box
          AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: isSelected ? AppConstants.primary.withOpacity(0.12) : Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isSelected ? AppConstants.primary : const Color(0xFFE2E8F0),
                width: isSelected ? 2 : 1,
              ),
              boxShadow: [
                BoxShadow(
                  color: isSelected ? AppConstants.primary.withOpacity(0.2) : Colors.black.withOpacity(0.04),
                  blurRadius: 6,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            alignment: Alignment.center,
            child: _getSubCategoryIcon(sub, isSelected),
          ),
          const SizedBox(height: 6),

          // Subcategory Title
          Text(
            subName,
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11,
              fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
              color: isSelected ? AppConstants.primary : AppConstants.secondary,
              height: 1.15,
            ),
          ),

          if (childCount > 0) ...[
            const SizedBox(height: 3),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
              decoration: BoxDecoration(
                color: isSelected ? AppConstants.primary : const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(
                '$childCount',
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.bold,
                  color: isSelected ? Colors.white : const Color(0xFF64748B),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _getSubCategoryIcon(Map<String, dynamic> sub, bool isSelected) {
    final iconUrl = sub['iconUrl'] ?? sub['image'] ?? sub['imageUrl'];
    final name = (sub['name'] ?? '').toString().toLowerCase();

    if (iconUrl != null && iconUrl.toString().isNotEmpty) {
      final urlStr = iconUrl.toString();

      // Check for local asset by filename for instant zero-latency loading
      final filename = urlStr.split('/').last.split('?').first;
      String? localAsset;
      if (filename == 'photo_studio.png' || name.contains('photo') || name.contains('studio')) {
        localAsset = 'assets/images/photo_studio.png';
      } else if (filename == 'plumbing_tap.png' || name.contains('plumb') || name.contains('tap')) {
        localAsset = 'assets/images/plumbing_tap.png';
      } else if (filename == 'electrician_bolt.png' || name.contains('electric')) {
        localAsset = 'assets/images/electrician_bolt.png';
      } else if (filename == 'appliance_repairs.png' || name.contains('ac') || name.contains('fridge') || name.contains('appliance')) {
        localAsset = 'assets/images/appliance_repairs.png';
      } else if (filename == 'deep_cleaning.png' || name.contains('clean') || name.contains('pest')) {
        localAsset = 'assets/images/deep_cleaning.png';
      } else if (filename == 'cable_technicians.png' || name.contains('cable') || name.contains('wifi') || name.contains('dth')) {
        localAsset = 'assets/images/cable_technicians.png';
      } else if (filename == 'mechanic_tools.png' || name.contains('mechanic') || name.contains('bike') || name.contains('car')) {
        localAsset = 'assets/images/mechanic_tools.png';
      } else if (filename == 'instant_delivery.png' || name.contains('delivery') || name.contains('courier')) {
        localAsset = 'assets/images/instant_delivery.png';
      } else if (filename == 'lease_rental.png' || name.contains('rental') || name.contains('lease')) {
        localAsset = 'assets/images/lease_rental.png';
      } else if (filename == 'local_jobs.png' || name.contains('job') || name.contains('driver')) {
        localAsset = 'assets/images/local_jobs.png';
      } else if (filename == 'education_cap.png' || name.contains('college') || name.contains('school')) {
        localAsset = 'assets/images/education_cap.png';
      } else if (filename == 'local_shop.png' || name.contains('shop') || name.contains('kirana')) {
        localAsset = 'assets/images/local_shop.png';
      }

      if (localAsset != null) {
        return Image.asset(
          localAsset,
          width: 32,
          height: 32,
          fit: BoxFit.contain,
          errorBuilder: (_, __, ___) => _buildNetworkOrFallback(urlStr, name, isSelected),
        );
      }

      return _buildNetworkOrFallback(urlStr, name, isSelected);
    }

    return _getFallbackSubIcon(name, isSelected);
  }

  Widget _buildNetworkOrFallback(String urlStr, String name, bool isSelected) {
    if (urlStr.startsWith('data:image')) {
      try {
        final base64Str = urlStr.split(',').last;
        return Image.memory(
          base64Decode(base64Str),
          width: 32,
          height: 32,
          fit: BoxFit.contain,
          errorBuilder: (_, __, ___) => _getFallbackSubIcon(name, isSelected),
        );
      } catch (_) {}
    } else if (urlStr.startsWith('http://') || urlStr.startsWith('https://')) {
      return Image.network(
        urlStr,
        width: 32,
        height: 32,
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => _getFallbackSubIcon(name, isSelected),
      );
    } else if (urlStr.startsWith('assets/')) {
      return Image.asset(
        urlStr,
        width: 32,
        height: 32,
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => _getFallbackSubIcon(name, isSelected),
      );
    }
    return _getFallbackSubIcon(name, isSelected);
  }

  Widget _getFallbackSubIcon(String name, bool isSelected) {
    if (name.contains('photo') || name.contains('camera') || name.contains('studio') || name.contains('portrait') || name.contains('shoot')) {
      return Image.asset('assets/images/photo_studio.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.camera_alt_rounded, const Color(0xFF8B5CF6)));
    }
    if (name.contains('plumb') || name.contains('tap') || name.contains('pipe') || name.contains('tank') || name.contains('valve') || name.contains('leak')) {
      return Image.asset('assets/images/plumbing_tap.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.plumbing_rounded, const Color(0xFF2563EB)));
    }
    if (name.contains('electric') || name.contains('wire') || name.contains('switch') || name.contains('fan') || name.contains('inverter')) {
      return Image.asset('assets/images/electrician_bolt.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.bolt_rounded, const Color(0xFFEAB308)));
    }
    if (name.contains('ac') || name.contains('fridge') || name.contains('appliance') || name.contains('tv') || name.contains('washing') || name.contains('refrigerator')) {
      return Image.asset('assets/images/appliance_repairs.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.tv_rounded, const Color(0xFFEC4899)));
    }
    if (name.contains('clean') || name.contains('pest') || name.contains('cockroach') || name.contains('deep')) {
      return Image.asset('assets/images/deep_cleaning.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.cleaning_services_rounded, const Color(0xFF06B6D4)));
    }
    if (name.contains('cable') || name.contains('wifi') || name.contains('dth') || name.contains('broadband') || name.contains('router')) {
      return Image.asset('assets/images/cable_technicians.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.wifi_rounded, const Color(0xFF3B82F6)));
    }
    if (name.contains('mechanic') || name.contains('bike') || name.contains('car') || name.contains('puncture') || name.contains('vehicle')) {
      return Image.asset('assets/images/mechanic_tools.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.build_rounded, const Color(0xFFEF4444)));
    }
    if (name.contains('delivery') || name.contains('courier') || name.contains('parcel') || name.contains('cargo')) {
      return Image.asset('assets/images/instant_delivery.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.local_shipping_rounded, const Color(0xFF10B981)));
    }
    if (name.contains('rental') || name.contains('lease') || name.contains('house') || name.contains('property')) {
      return Image.asset('assets/images/lease_rental.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.apartment_rounded, const Color(0xFFF97316)));
    }
    if (name.contains('job') || name.contains('vacancy') || name.contains('driver') || name.contains('retail') || name.contains('staff')) {
      return Image.asset('assets/images/local_jobs.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.work_rounded, const Color(0xFFF59E0B)));
    }
    if (name.contains('education') || name.contains('college') || name.contains('school') || name.contains('institute')) {
      return Image.asset('assets/images/education_cap.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.school_rounded, const Color(0xFF6366F1)));
    }
    if (name.contains('shop') || name.contains('kirana') || name.contains('grocery')) {
      return Image.asset('assets/images/local_shop.png', width: 32, height: 32, fit: BoxFit.contain, errorBuilder: (_, __, ___) => _fallbackVector(Icons.storefront_rounded, const Color(0xFF10B981)));
    }
    return _fallbackVector(Icons.layers_rounded, widget.category.color);
  }

  Widget _fallbackVector(IconData icon, Color color) {
    return Icon(icon, color: color, size: 26);
  }

  Widget _buildChildServicesSection() {
    final sub = _selectedSubCategory!;
    final childList = (sub['childCategories'] as List?) ?? [];
    final subName = sub['name'] ?? 'Services';

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFFFFBEB),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFFDE68A)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.stars_rounded, color: Color(0xFFD97706), size: 20),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Packages & Options in $subName',
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Color(0xFF92400E)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ...childList.map((child) {
            final cMap = child is Map<String, dynamic> ? child : <String, dynamic>{'name': child.toString()};
            final title = cMap['name']?.toString() ?? 'Service Option';
            final desc = cMap['description']?.toString() ?? '';
            final duration = cMap['duration']?.toString() ?? '';
            final price = cMap['basePrice'] ?? cMap['price'];

            return Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFFDE68A)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF0F172A)),
                        ),
                        if (desc.isNotEmpty) ...[
                          const SizedBox(height: 3),
                          Text(desc, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                        ],
                        if (duration.isNotEmpty || price != null) ...[
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              if (duration.isNotEmpty) ...[
                                const Icon(Icons.timer_outlined, size: 12, color: Color(0xFFD97706)),
                                const SizedBox(width: 3),
                                Text(duration, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: Color(0xFFD97706))),
                                const SizedBox(width: 10),
                              ],
                              if (price != null) ...[
                                Text('₹$price', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: Color(0xFF059669))),
                              ],
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => QuickRequestScreen(
                            preselectedCategory: widget.category,
                            preselectedSubCategory: _selectedSubCategory,
                            preselectedChildTask: cMap,
                          ),
                        ),
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppConstants.primary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                      elevation: 0,
                    ),
                    child: const Text('Book Now', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 11.5)),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildQuickRequestBanner() {
    final title = _selectedSubCategory != null
        ? 'Need ${_selectedSubCategory!['name']}?'
        : 'Need ${widget.category.name}?';

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        gradient: const LinearGradient(colors: [Color(0xFFFFF7ED), Color(0xFFFFEDD5)]),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFFDBA74)),
        boxShadow: [
          BoxShadow(color: Colors.orange.withOpacity(0.08), blurRadius: 10, offset: const Offset(0, 3)),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: AppConstants.primary,
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Icon(Icons.flash_on_rounded, color: Colors.white, size: 24),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Color(0xFF9A3412)),
                ),
                const SizedBox(height: 2),
                Text(
                  'Post your problem & alert all verified nearby experts',
                  style: const TextStyle(fontSize: 11.5, color: Color(0xFFC2410C)),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          ElevatedButton(
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => QuickRequestScreen(
                    preselectedCategory: widget.category,
                    preselectedSubCategory: _selectedSubCategory,
                  ),
                ),
              );
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: AppConstants.primary,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              elevation: 0,
            ),
            child: const Text('Post Request', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
          ),
        ],
      ),
    );
  }

  Widget _buildNoSpecialistsCard() {
    final name = _selectedSubCategory != null ? _selectedSubCategory!['name'] : widget.category.name;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: const BoxDecoration(
              color: Color(0xFFF1F5F9),
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.person_search_rounded, color: Color(0xFF64748B), size: 32),
          ),
          const SizedBox(height: 14),
          Text(
            'Direct Request Available for $name',
            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: AppConstants.secondary),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 6),
          const Text(
            'We are actively onboarding verified partners in Anakapalli & Chodavaram. You can still post your requirement now and nearby specialists will contact you directly!',
            style: TextStyle(fontSize: 12, color: Color(0xFF64748B), height: 1.35),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            height: 44,
            child: ElevatedButton.icon(
              onPressed: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => QuickRequestScreen(
                      preselectedCategory: widget.category,
                      preselectedSubCategory: _selectedSubCategory,
                    ),
                  ),
                );
              },
              icon: const Icon(Icons.flash_on_rounded, size: 18),
              label: const Text('Request Specialist Now', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppConstants.primary,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCleanSpecialistCard(Map<String, dynamic> provider) {
    final name = provider['name']?.toString() ?? 'Specialist';
    final subName = provider['subCategoryName']?.toString() ?? provider['categoryName']?.toString() ?? widget.category.name;
    final shop = provider['shopName']?.toString();
    final isOnline = provider['isOnline'] == true;
    final rating = (provider['rating'] as num?)?.toDouble() ?? 4.9;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: () {
            // Open clean Full Details Page
            Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => TechnicianDetailScreen(
                  provider: provider,
                  category: widget.category,
                ),
              ),
            );
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // 1. Avatar with Live Status Dot
                Stack(
                  children: [
                    CircleAvatar(
                      radius: 27,
                      backgroundColor: AppConstants.primary.withOpacity(0.12),
                      child: Text(
                        name.isNotEmpty ? name[0].toUpperCase() : 'S',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 20, color: AppConstants.primary),
                      ),
                    ),
                    Positioned(
                      bottom: 1,
                      right: 1,
                      child: Container(
                        width: 13,
                        height: 13,
                        decoration: BoxDecoration(
                          color: isOnline ? const Color(0xFF10B981) : const Color(0xFF94A3B8),
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2.2),
                        ),
                      ),
                    ),
                  ],
                ),

                const SizedBox(width: 14),

                // 2. Middle Details (Name, Skill, Shop/Rating)
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              name,
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 16,
                                color: Color(0xFF0F172A),
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 4),
                          const Icon(Icons.verified_rounded, size: 16, color: Color(0xFF2563EB)),
                        ],
                      ),
                      const SizedBox(height: 3),
                      Text(
                        subName,
                        style: const TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                          color: AppConstants.primary,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 3),
                      if (shop != null && shop.isNotEmpty)
                        Text(
                          '🏪 $shop',
                          style: const TextStyle(fontSize: 11.5, color: Color(0xFF64748B)),
                          overflow: TextOverflow.ellipsis,
                        )
                      else
                        Row(
                          children: [
                            const Icon(Icons.star_rounded, size: 14, color: AppConstants.accentGold),
                            const SizedBox(width: 3),
                            Text(
                              '$rating',
                              style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold, color: Color(0xFF334155)),
                            ),
                            const SizedBox(width: 4),
                            const Text('• Verified Specialist', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                          ],
                        ),
                    ],
                  ),
                ),

                const SizedBox(width: 12),

                // 3. Right Action Column (Neatly Aligned: Top = Duty Pill, Bottom = Call Button)
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // On-Duty Status Pill
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
                      decoration: BoxDecoration(
                        color: isOnline ? const Color(0xFFECFDF5) : const Color(0xFFF1F5F9),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: isOnline ? const Color(0xFFA7F3D0) : const Color(0xFFCBD5E1)),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 6,
                            height: 6,
                            decoration: BoxDecoration(
                              color: isOnline ? const Color(0xFF10B981) : const Color(0xFF94A3B8),
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 4.5),
                          Text(
                            isOnline ? 'On-Duty' : 'Offline',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                              color: isOnline ? const Color(0xFF065F46) : const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 8),

                    // Modern Call Button
                    InkWell(
                      onTap: () => _showDirectCallDialog(provider),
                      borderRadius: BorderRadius.circular(20),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                        decoration: BoxDecoration(
                          color: const Color(0xFF059669),
                          borderRadius: BorderRadius.circular(20),
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFF059669).withOpacity(0.25),
                              blurRadius: 6,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.call_rounded, size: 14, color: Colors.white),
                            SizedBox(width: 5),
                            Text(
                              'Call',
                              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: Colors.white),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
