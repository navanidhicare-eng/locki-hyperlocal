import 'package:flutter/material.dart';
import '../core/constants.dart';
import '../services/api_service.dart';

class PostResaleScreen extends StatefulWidget {
  const PostResaleScreen({Key? key}) : super(key: key);

  @override
  State<PostResaleScreen> createState() => _PostResaleScreenState();
}

class _PostResaleScreenState extends State<PostResaleScreen> {
  final ApiService _api = ApiService();
  final _formKey = GlobalKey<FormState>();

  final TextEditingController _titleController = TextEditingController();
  final TextEditingController _priceController = TextEditingController();
  final TextEditingController _descriptionController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _locationController = TextEditingController();
  final TextEditingController _imageUrlController = TextEditingController();

  String _selectedSubCategory = 'Second-Hand Bikes & Vehicles';
  String _selectedCondition = 'Good Condition';
  bool _isNegotiable = true;
  bool _isSubmitting = false;

  final List<String> _subCategories = [
    'Second-Hand Bikes & Vehicles',
    'Used Mobiles & Electronics',
    'Furniture & Home Decor',
    'Home Appliances & Gadgets',
    'Cattle & Farm Livestock',
    'General Items'
  ];

  final List<Map<String, String>> _conditions = [
    {'value': 'Like New', 'label': 'Like New (కొత్తది వలే)'},
    {'value': 'Good Condition', 'label': 'Good Condition (మంచి స్థితి)'},
    {'value': 'Fair Condition', 'label': 'Fair Condition (వాడుకలో ఉన్నది)'},
  ];

  @override
  void initState() {
    super.initState();
    final user = _api.currentUser;
    if (user != null) {
      if (user['name'] != null) _nameController.text = user['name'].toString();
      if (user['phone'] != null) _phoneController.text = user['phone'].toString();
    }
    _locationController.text = '${ApiService.selectedLocationTitle}, ${ApiService.selectedLocationSubtitle}';
  }

  @override
  void dispose() {
    _titleController.dispose();
    _priceController.dispose();
    _descriptionController.dispose();
    _phoneController.dispose();
    _nameController.dispose();
    _locationController.dispose();
    _imageUrlController.dispose();
    super.dispose();
  }

  Future<void> _submitListing() async {
    if (!_formKey.currentState!.validate()) return;

    final price = double.tryParse(_priceController.text.trim());
    if (price == null || price <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter a valid selling price')),
      );
      return;
    }

    setState(() => _isSubmitting = true);

    List<String> images = [];
    if (_imageUrlController.text.trim().isNotEmpty) {
      images.add(_imageUrlController.text.trim());
    } else {
      // Default placeholder based on subcategory
      if (_selectedSubCategory.contains('Bikes')) {
        images.add('https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80');
      } else if (_selectedSubCategory.contains('Mobiles')) {
        images.add('https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=800&auto=format&fit=crop&q=80');
      } else if (_selectedSubCategory.contains('Furniture')) {
        images.add('https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&auto=format&fit=crop&q=80');
      } else if (_selectedSubCategory.contains('Cattle')) {
        images.add('https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?w=800&auto=format&fit=crop&q=80');
      } else {
        images.add('https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=800&auto=format&fit=crop&q=80');
      }
    }

    final cleanCondition = _selectedCondition.split(' (')[0];

    final result = await _api.postResaleItem(
      title: _titleController.text.trim(),
      subCategory: _selectedSubCategory,
      price: price,
      isNegotiable: _isNegotiable,
      condition: cleanCondition,
      description: _descriptionController.text.trim(),
      images: images,
      sellerPhone: _phoneController.text.trim(),
      sellerName: _nameController.text.trim(),
      location: _locationController.text.trim(),
    );

    if (!mounted) return;
    setState(() => _isSubmitting = false);

    if (result != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('🎉 Your item has been listed for sale successfully!'),
          backgroundColor: Color(0xFF059669),
        ),
      );
      Navigator.pop(context, true);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Failed to publish item. Please try again.'),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text('Sell an Item / పాత వస్తువు అమ్మండి', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.secondary,
        elevation: 0.5,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Info Banner
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFECFDF5),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFA7F3D0)),
                ),
                child: Row(
                  children: const [
                    Icon(Icons.handshake_outlined, color: Color(0xFF059669), size: 24),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Post used bikes, mobiles, furniture or cattle. Direct phone & WhatsApp inquiries with 0% commission!',
                        style: TextStyle(fontSize: 12, color: Color(0xFF047857), fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),

              // 1. Select Sub-Category
              _buildSectionTitle('1. Category of Item *'),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: _subCategories.contains(_selectedSubCategory) ? _selectedSubCategory : _subCategories.first,
                    isExpanded: true,
                    items: _subCategories.map((cat) {
                      return DropdownMenuItem<String>(
                        value: cat,
                        child: Text(cat, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      );
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedSubCategory = val);
                    },
                  ),
                ),
              ),
              const SizedBox(height: 16),

              // 2. Title
              _buildSectionTitle('2. Item Title / Name *'),
              TextFormField(
                controller: _titleController,
                decoration: _inputDeco('e.g. Hero Splendor Plus 2021 Model (Clear RC)'),
                validator: (val) => (val == null || val.trim().isEmpty) ? 'Please enter a title' : null,
              ),
              const SizedBox(height: 16),

              // 3. Price & Negotiable Switch
              _buildSectionTitle('3. Expected Selling Price (₹) *'),
              Row(
                children: [
                  Expanded(
                    flex: 3,
                    child: TextFormField(
                      controller: _priceController,
                      keyboardType: TextInputType.number,
                      decoration: _inputDeco('e.g. 45000', prefixText: '₹ '),
                      validator: (val) => (val == null || val.trim().isEmpty) ? 'Enter price' : null,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 2,
                    child: InkWell(
                      onTap: () => setState(() => _isNegotiable = !_isNegotiable),
                      borderRadius: BorderRadius.circular(10),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
                        decoration: BoxDecoration(
                          color: _isNegotiable ? const Color(0xFFECFDF5) : Colors.white,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: _isNegotiable ? const Color(0xFF059669) : const Color(0xFFE2E8F0)),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              _isNegotiable ? Icons.check_box : Icons.check_box_outline_blank,
                              size: 18,
                              color: _isNegotiable ? const Color(0xFF059669) : Colors.grey,
                            ),
                            const SizedBox(width: 6),
                            const Text('Negotiable', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // 4. Condition
              _buildSectionTitle('4. Item Condition *'),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: _conditions.any((c) => c['value'] == _selectedCondition)
                        ? _selectedCondition
                        : _conditions[1]['value'],
                    isExpanded: true,
                    items: _conditions.map((c) {
                      return DropdownMenuItem<String>(
                        value: c['value']!,
                        child: Text(c['label']!, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                      );
                    }).toList(),
                    onChanged: (val) {
                      if (val != null) setState(() => _selectedCondition = val);
                    },
                  ),
                ),
              ),
              const SizedBox(height: 16),

              // 5. Description
              _buildSectionTitle('5. Description & Specifications'),
              TextFormField(
                controller: _descriptionController,
                maxLines: 3,
                decoration: _inputDeco('e.g. Single owner driven, valid insurance, good battery condition...'),
              ),
              const SizedBox(height: 16),

              // 6. Photo URL
              _buildSectionTitle('6. Item Photo URL (Optional)'),
              TextFormField(
                controller: _imageUrlController,
                decoration: _inputDeco('https://... (or leave empty for default image)'),
              ),
              const SizedBox(height: 16),

              // 7. Seller Info
              _buildSectionTitle('7. Contact & Location *'),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  children: [
                    TextFormField(
                      controller: _nameController,
                      decoration: const InputDecoration(
                        labelText: 'Your Name *',
                        isDense: true,
                        border: UnderlineInputBorder(),
                      ),
                      validator: (val) => (val == null || val.trim().isEmpty) ? 'Enter your name' : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _phoneController,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(
                        labelText: 'Phone Number (For Buyers to Call) *',
                        isDense: true,
                        border: UnderlineInputBorder(),
                      ),
                      validator: (val) => (val == null || val.trim().isEmpty) ? 'Enter phone number' : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _locationController,
                      decoration: const InputDecoration(
                        labelText: 'Town / Village / Landmark *',
                        isDense: true,
                        border: UnderlineInputBorder(),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 28),

              // Submit Button
              SizedBox(
                width: double.infinity,
                height: 50,
                child: ElevatedButton.icon(
                  onPressed: _isSubmitting ? null : _submitListing,
                  icon: _isSubmitting
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                      : const Icon(Icons.check_circle, size: 20),
                  label: Text(_isSubmitting ? 'Publishing Listing...' : 'Publish Item for Sale Now'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF059669),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                    elevation: 1,
                  ),
                ),
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(
        title,
        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppConstants.secondary),
      ),
    );
  }

  InputDecoration _inputDeco(String hint, {String? prefixText}) {
    return InputDecoration(
      hintText: hint,
      prefixText: prefixText,
      prefixStyle: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF059669)),
      filled: true,
      fillColor: Colors.white,
      hintStyle: const TextStyle(fontSize: 12, color: AppConstants.textDim),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFF059669), width: 1.5)),
    );
  }
}
