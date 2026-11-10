import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../services/api_service.dart';
import 'post_resale_screen.dart';
import 'resale_detail_screen.dart';

class BuySellScreen extends StatefulWidget {
  final String? initialSubCategory;

  const BuySellScreen({Key? key, this.initialSubCategory}) : super(key: key);

  @override
  State<BuySellScreen> createState() => _BuySellScreenState();
}

class _BuySellScreenState extends State<BuySellScreen> {
  final ApiService _api = ApiService();
  final TextEditingController _searchController = TextEditingController();

  List<Map<String, dynamic>> _items = [];
  bool _loading = true;
  String _selectedSubCategory = 'all';

  final List<Map<String, String>> _filterTabs = [
    {'key': 'all', 'label': 'All Items'},
    {'key': 'Second-Hand Bikes & Vehicles', 'label': '🏍️ Bikes & Vehicles'},
    {'key': 'Used Mobiles & Electronics', 'label': '📱 Mobiles & TVs'},
    {'key': 'Furniture & Home Decor', 'label': '🪑 Furniture'},
    {'key': 'Cattle & Farm Livestock', 'label': '🐄 Cattle & Livestock'},
    {'key': 'Home Appliances & Gadgets', 'label': '❄️ Appliances'},
    {'key': 'General Items', 'label': '📦 General'},
  ];

  @override
  void initState() {
    super.initState();
    if (widget.initialSubCategory != null && widget.initialSubCategory!.isNotEmpty) {
      _selectedSubCategory = widget.initialSubCategory!;
    }
    _fetchItems();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _fetchItems() async {
    setState(() => _loading = true);
    final items = await _api.fetchResaleItems(
      subCategory: _selectedSubCategory == 'all' ? null : _selectedSubCategory,
      search: _searchController.text.trim().isEmpty ? null : _searchController.text.trim(),
    );
    if (mounted) {
      setState(() {
        _items = items;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              '🤝 Buy & Sell / Resale',
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 17, color: AppConstants.secondary),
            ),
            Row(
              children: [
                const Icon(Icons.location_on, size: 11, color: Color(0xFF059669)),
                const SizedBox(width: 3),
                Text(
                  '${ApiService.selectedLocationTitle} & Nearby',
                  style: const TextStyle(fontSize: 11, color: Color(0xFF059669), fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ],
        ),
        backgroundColor: Colors.white,
        elevation: 0.5,
        foregroundColor: AppConstants.secondary,
      ),
      body: Column(
        children: [
          // 1. Search Box
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
            child: Container(
              height: 44,
              decoration: BoxDecoration(
                color: const Color(0xFFF1F5F9),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: TextField(
                controller: _searchController,
                onSubmitted: (_) => _fetchItems(),
                textInputAction: TextInputAction.search,
                decoration: InputDecoration(
                  hintText: 'Search bikes, mobiles, furniture, cows...',
                  hintStyle: const TextStyle(fontSize: 12, color: AppConstants.textDim),
                  prefixIcon: const Icon(Icons.search, size: 20, color: Color(0xFF059669)),
                  suffixIcon: _searchController.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear, size: 18),
                          onPressed: () {
                            _searchController.clear();
                            _fetchItems();
                          },
                        )
                      : null,
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(vertical: 12),
                ),
              ),
            ),
          ),

          // 2. Subcategory Filter Pills
          Container(
            color: Colors.white,
            padding: const EdgeInsets.only(bottom: 10),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 14),
              child: Row(
                children: _filterTabs.map((tab) {
                  final isSelected = _selectedSubCategory == tab['key'];
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(tab['label']!),
                      selected: isSelected,
                      onSelected: (_) {
                        setState(() => _selectedSubCategory = tab['key']!);
                        _fetchItems();
                      },
                      selectedColor: const Color(0xFF059669),
                      backgroundColor: const Color(0xFFF1F5F9),
                      labelStyle: TextStyle(
                        color: isSelected ? Colors.white : AppConstants.secondary,
                        fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                        fontSize: 12,
                      ),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      side: BorderSide(
                        color: isSelected ? const Color(0xFF059669) : const Color(0xFFE2E8F0),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
          ),
          const Divider(height: 1, color: Color(0xFFE2E8F0)),

          // 3. Resale Items Grid
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator(color: Color(0xFF059669)))
                : _items.isEmpty
                    ? _buildEmptyState()
                    : RefreshIndicator(
                        onRefresh: _fetchItems,
                        color: const Color(0xFF059669),
                        child: GridView.builder(
                          padding: const EdgeInsets.all(12),
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            childAspectRatio: 0.70,
                            crossAxisSpacing: 10,
                            mainAxisSpacing: 10,
                          ),
                          itemCount: _items.length,
                          itemBuilder: (ctx, idx) => _buildItemCard(_items[idx]),
                        ),
                      ),
          ),
        ],
      ),

      // 4. Floating Action Button: SELL AN ITEM
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () async {
          final res = await Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const PostResaleScreen()),
          );
          if (res == true) {
            _fetchItems();
          }
        },
        backgroundColor: const Color(0xFF059669),
        icon: const Icon(Icons.add_a_photo_outlined, color: Colors.white, size: 20),
        label: const Text(
          'Sell an Item / అమ్మండి',
          style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
        ),
      ),
    );
  }

  Widget _buildItemCard(Map<String, dynamic> item) {
    final title = item['title'] ?? 'Resale Item';
    final price = (item['price'] ?? 0).toDouble();
    final condition = item['condition'] ?? 'Good';
    final location = item['location'] ?? 'Chodavaram';
    final isNegotiable = item['isNegotiable'] != false;
    final List<String> images = (item['images'] is List && (item['images'] as List).isNotEmpty)
        ? List<String>.from(item['images'])
        : ['https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80'];

    return InkWell(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => ResaleDetailScreen(item: item)),
        );
      },
      borderRadius: BorderRadius.circular(12),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: [
            BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 6, offset: const Offset(0, 2)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Image with Condition Badge
            Stack(
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(11)),
                  child: AspectRatio(
                    aspectRatio: 1.25,
                    child: Image.network(
                      images.first,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        color: const Color(0xFFE2E8F0),
                        child: const Icon(Icons.image_not_supported, color: Color(0xFF94A3B8)),
                      ),
                    ),
                  ),
                ),
                Positioned(
                  top: 6,
                  left: 6,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(0.65),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Text(
                      condition,
                      style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
                if (isNegotiable)
                  Positioned(
                    bottom: 6,
                    right: 6,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: const Color(0xFF059669),
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: const Text(
                        'Negotiable',
                        style: TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
              ],
            ),

            // Item Details
            Padding(
              padding: const EdgeInsets.all(9),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '₹${price.toInt().toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]},')}',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFF059669),
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                      color: AppConstants.secondary,
                      height: 1.2,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      const Icon(Icons.location_on, size: 11, color: AppConstants.textDim),
                      const SizedBox(width: 3),
                      Expanded(
                        child: Text(
                          location,
                          style: const TextStyle(fontSize: 10, color: AppConstants.textMuted),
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
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 70,
              height: 70,
              decoration: BoxDecoration(
                color: const Color(0xFFECFDF5),
                shape: BoxShape.circle,
                border: Border.all(color: const Color(0xFFA7F3D0)),
              ),
              child: const Icon(Icons.storefront_outlined, size: 36, color: Color(0xFF059669)),
            ),
            const SizedBox(height: 14),
            const Text(
              'No items found in this category',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: AppConstants.secondary),
            ),
            const SizedBox(height: 6),
            const Text(
              'Be the first one in your town to post a used bike, mobile or furniture for sale!',
              style: TextStyle(fontSize: 12, color: AppConstants.textMuted),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 18),
            ElevatedButton.icon(
              onPressed: () async {
                final res = await Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const PostResaleScreen()),
                );
                if (res == true) _fetchItems();
              },
              icon: const Icon(Icons.add_a_photo_outlined, size: 16),
              label: const Text('Post Your Item Now'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF059669),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

