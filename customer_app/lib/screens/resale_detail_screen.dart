import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/constants.dart';

class ResaleDetailScreen extends StatefulWidget {
  final Map<String, dynamic> item;

  const ResaleDetailScreen({Key? key, required this.item}) : super(key: key);

  @override
  State<ResaleDetailScreen> createState() => _ResaleDetailScreenState();
}

class _ResaleDetailScreenState extends State<ResaleDetailScreen> {
  int _currentImageIndex = 0;
  late final PageController _pageController;

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  Future<void> _makePhoneCall(String phone) async {
    final cleanPhone = phone.replaceAll(RegExp(r'[^0-9]'), '');
    final Uri url = Uri.parse('tel:$cleanPhone');
    try {
      if (await canLaunchUrl(url)) {
        await launchUrl(url);
      } else {
        Clipboard.setData(ClipboardData(text: cleanPhone));
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Phone number copied to clipboard: $cleanPhone')),
          );
        }
      }
    } catch (_) {
      Clipboard.setData(ClipboardData(text: cleanPhone));
    }
  }

  Future<void> _openWhatsApp(String phone, String title) async {
    final cleanPhone = phone.replaceAll(RegExp(r'[^0-9]'), '');
    final msg = Uri.encodeComponent(
      'Hello, I am interested in your listing on Locki App: "$title". Is it still available?',
    );
    final Uri url = Uri.parse('https://wa.me/91$cleanPhone?text=$msg');
    try {
      if (await canLaunchUrl(url)) {
        await launchUrl(url, mode: LaunchMode.externalApplication);
      } else {
        _makePhoneCall(phone);
      }
    } catch (_) {
      _makePhoneCall(phone);
    }
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final title = item['title'] ?? 'Resale Item';
    final price = (item['price'] ?? 0).toDouble();
    final isNegotiable = item['isNegotiable'] != false;
    final condition = item['condition'] ?? 'Good Condition';
    final subCategory = item['subCategory'] ?? 'General';
    final description = item['description'] ?? 'No description provided.';
    final sellerName = item['sellerName'] ?? 'Verified Citizen';
    final sellerPhone = item['sellerPhone'] ?? '9010737882';
    final location = item['location'] ?? 'Chodavaram, Anakapalli';
    final views = item['viewsCount'] ?? 1;

    final List<String> images = (item['images'] is List && (item['images'] as List).isNotEmpty)
        ? List<String>.from(item['images'])
        : ['https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80'];

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text('Item Details', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.secondary,
        elevation: 0.5,
        actions: [
          IconButton(
            icon: const Icon(Icons.share_outlined),
            onPressed: () {
              Clipboard.setData(ClipboardData(
                text: 'Check out "$title" for ₹${price.toInt()} on Locki App! Location: $location. Contact: $sellerPhone',
              ));
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Listing details copied to share!')),
              );
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. Photo Gallery Carousel
            Stack(
              children: [
                SizedBox(
                  height: 280,
                  width: double.infinity,
                  child: PageView.builder(
                    controller: _pageController,
                    itemCount: images.length,
                    onPageChanged: (i) => setState(() => _currentImageIndex = i),
                    itemBuilder: (ctx, idx) {
                      return Image.network(
                        images[idx],
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => Container(
                          color: const Color(0xFFE2E8F0),
                          child: const Icon(Icons.image_not_supported, size: 50, color: Color(0xFF94A3B8)),
                        ),
                      );
                    },
                  ),
                ),
                if (images.length > 1)
                  Positioned(
                    bottom: 12,
                    right: 14,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.black.withOpacity(0.65),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        '${_currentImageIndex + 1} / ${images.length}',
                        style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                Positioned(
                  top: 12,
                  left: 14,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: const Color(0xFF059669),
                      borderRadius: BorderRadius.circular(8),
                      boxShadow: [
                        BoxShadow(color: Colors.black.withOpacity(0.15), blurRadius: 4),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: const [
                        Icon(Icons.verified, color: Colors.white, size: 14),
                        SizedBox(width: 4),
                        Text(
                          'Direct Resale',
                          style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),

            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // 2. Price & Negotiable Badge
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Text(
                        '₹${price.toInt().toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]},')}',
                        style: const TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF059669),
                          letterSpacing: -0.5,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: isNegotiable ? const Color(0xFFECFDF5) : const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: isNegotiable ? const Color(0xFFA7F3D0) : const Color(0xFFCBD5E1)),
                        ),
                        child: Text(
                          isNegotiable ? '🤝 Price Negotiable (బేరం ఆడవచ్చు)' : '🔒 Fixed Price',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: isNegotiable ? const Color(0xFF047857) : const Color(0xFF64748B),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),

                  // 3. Title
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: AppConstants.secondary,
                      height: 1.3,
                    ),
                  ),
                  const SizedBox(height: 12),

                  // 4. Tags Row (Category, Condition, Location)
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _badge(Icons.category_outlined, subCategory, const Color(0xFFEFF6FF), const Color(0xFF1D4ED8)),
                      _badge(Icons.check_circle_outline, condition, const Color(0xFFFEF3C7), const Color(0xFFB45309)),
                      _badge(Icons.remove_red_eye_outlined, '$views views', const Color(0xFFF1F5F9), const Color(0xFF64748B)),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // Location Card
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.location_on, color: AppConstants.primary, size: 20),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            location,
                            style: const TextStyle(fontSize: 13, color: AppConstants.secondary, fontWeight: FontWeight.w600),
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 20),

                  // 5. Description
                  const Text(
                    'Item Description',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: AppConstants.secondary),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Text(
                      description,
                      style: const TextStyle(fontSize: 13, color: Color(0xFF334155), height: 1.5),
                    ),
                  ),

                  const SizedBox(height: 20),

                  // 6. Seller Profile Card
                  const Text(
                    'Seller Information',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: AppConstants.secondary),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 24,
                          backgroundColor: const Color(0xFF059669).withOpacity(0.12),
                          child: Text(
                            sellerName.isNotEmpty ? sellerName[0].toUpperCase() : 'S',
                            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF059669)),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                sellerName,
                                style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: AppConstants.secondary),
                              ),
                              const SizedBox(height: 2),
                              Row(
                                children: const [
                                  Icon(Icons.shield, color: Color(0xFF059669), size: 13),
                                  SizedBox(width: 4),
                                  Text(
                                    'Verified Local Seller',
                                    style: TextStyle(fontSize: 11, color: Color(0xFF059669), fontWeight: FontWeight.w600),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 20),

                  // 7. Safety Advice Notice (Very important for OLX style apps)
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFFBEB),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFFDE68A)),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: const [
                        Icon(Icons.security, color: Color(0xFFD97706), size: 22),
                        SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Locki Safety & Trust Guidelines',
                                style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF92400E)),
                              ),
                              SizedBox(height: 4),
                              Text(
                                '• Meet the seller in person at a safe public location in town.\n• Inspect the item/vehicle physically before paying.\n• Avoid paying any advance booking or token money online.',
                                style: TextStyle(fontSize: 11, color: Color(0xFFB45309), height: 1.4),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 90), // Bottom padding for sticky action bar
                ],
              ),
            ),
          ],
        ),
      ),

      // 8. Sticky Bottom Contact Bar (Call & WhatsApp)
      bottomSheet: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [
            BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 10, offset: const Offset(0, -4)),
          ],
        ),
        child: SafeArea(
          child: Row(
            children: [
              // 1. Call Button
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () => _makePhoneCall(sellerPhone),
                  icon: const Icon(Icons.call, size: 18),
                  label: const Text('Call Seller'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0F172A),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 13),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                    elevation: 0,
                  ),
                ),
              ),
              const SizedBox(width: 12),

              // 2. WhatsApp Button
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () => _openWhatsApp(sellerPhone, title),
                  icon: const Icon(Icons.chat, size: 18),
                  label: const Text('WhatsApp Chat'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF25D366),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 13),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                    elevation: 0,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _badge(IconData icon, String text, Color bg, Color textCol) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: textCol),
          const SizedBox(width: 4),
          Text(
            text,
            style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: textCol),
          ),
        ],
      ),
    );
  }
}

