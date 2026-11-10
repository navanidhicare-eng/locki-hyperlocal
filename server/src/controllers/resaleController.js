const db = require('../data/db');
const { createNotificationInternal } = require('./notificationController');

function ensureResaleCollection() {
  if (!Array.isArray(db.data.resaleItems)) {
    db.data.resaleItems = [
      {
        id: 'resale_seed_1',
        title: 'Hero Splendor Plus 2021 (Self Start - 1st Owner)',
        category: 'cat_buy_sell',
        categoryName: 'Buy & Sell (Resale)',
        subCategory: 'Second-Hand Bikes & Vehicles',
        price: 52000,
        isNegotiable: true,
        condition: 'Good Condition',
        description: 'Single hand driven in Chodavaram. 38,000 KM running, clear RC and valid insurance till 2027. New tyres fitted last month.',
        images: [
          'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&auto=format&fit=crop&q=80'
        ],
        sellerName: 'Ramesh Varma',
        sellerPhone: '9010737882',
        sellerWhatsapp: '9010737882',
        location: 'Near RTC Complex, Chodavaram',
        district: 'Anakapalli',
        mandal: 'Chodavaram',
        village: 'Chodavaram Town',
        status: 'available',
        postedBy: 'customer',
        viewsCount: 42,
        isApproved: true,
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
      },
      {
        id: 'resale_seed_2',
        title: 'Samsung 43 inch 4K Ultra HD Smart LED TV',
        category: 'cat_buy_sell',
        categoryName: 'Buy & Sell (Resale)',
        subCategory: 'Used Mobiles & Electronics',
        price: 18500,
        isNegotiable: true,
        condition: 'Like New',
        description: 'Used for only 1 year. Box, remote and bill available. Selling due to upgrading to 55 inch. Perfect display without single scratch.',
        images: [
          'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=800&auto=format&fit=crop&q=80'
        ],
        sellerName: 'Kalyan Kumar',
        sellerPhone: '9010737882',
        sellerWhatsapp: '9010737882',
        location: 'RCM Church Road, Chodavaram',
        district: 'Anakapalli',
        mandal: 'Chodavaram',
        village: 'Chodavaram Town',
        status: 'available',
        postedBy: 'customer',
        viewsCount: 28,
        isApproved: true,
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
      },
      {
        id: 'resale_seed_3',
        title: 'Pure Teak Wood 3+1+1 Sofa Set with Center Table',
        category: 'cat_buy_sell',
        categoryName: 'Buy & Sell (Resale)',
        subCategory: 'Furniture & Home Decor',
        price: 24000,
        isNegotiable: true,
        condition: 'Good Condition',
        description: 'Made with solid country teak wood (తేగ కర్ర). Very strong build with high density washable cushion covers. Moving to Vizag, urgent sale.',
        images: [
          'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&auto=format&fit=crop&q=80'
        ],
        sellerName: 'Suresh Babu',
        sellerPhone: '9010737882',
        sellerWhatsapp: '9010737882',
        location: 'Station Road, Anakapalli',
        district: 'Anakapalli',
        mandal: 'Anakapalli',
        village: 'Anakapalli Town',
        status: 'available',
        postedBy: 'customer',
        viewsCount: 35,
        isApproved: true,
        createdAt: new Date(Date.now() - 3600000 * 6).toISOString()
      },
      {
        id: 'resale_seed_4',
        title: 'Murrah Breed Dairy Buffalo with 2-Month Calf (ఆవు / గేదె)',
        category: 'cat_buy_sell',
        categoryName: 'Buy & Sell (Resale)',
        subCategory: 'Cattle & Farm Livestock',
        price: 68000,
        isNegotiable: true,
        condition: 'Healthy / High Yield',
        description: 'Daily 12 Litres milk yield. Very calm nature, healthy female calf. Veterinary certified healthy.',
        images: [
          'https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?w=800&auto=format&fit=crop&q=80'
        ],
        sellerName: 'Appala Naidu',
        sellerPhone: '9010737882',
        sellerWhatsapp: '9010737882',
        location: 'Govada Village, Chodavaram Mandal',
        district: 'Anakapalli',
        mandal: 'Chodavaram',
        village: 'Govada',
        status: 'available',
        postedBy: 'customer',
        viewsCount: 65,
        isApproved: true,
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
      }
    ];
    db.save();
  }
}

// GET /api/resale
exports.getAllResaleItems = (req, res) => {
  try {
    ensureResaleCollection();
    let items = db.data.resaleItems || [];

    const { subCategory, mandal, search, status, minPrice, maxPrice } = req.query;

    if (status && status !== 'all') {
      items = items.filter(i => i.status === status);
    } else if (!status) {
      // Default to available
      items = items.filter(i => i.status === 'available');
    }

    if (subCategory && subCategory !== 'all') {
      items = items.filter(i => (i.subCategory || '').toLowerCase() === subCategory.toLowerCase());
    }

    if (mandal && mandal !== 'all') {
      items = items.filter(i => (i.mandal || '').toLowerCase() === mandal.toLowerCase());
    }

    if (minPrice) {
      const min = Number(minPrice);
      if (!isNaN(min)) items = items.filter(i => (i.price || 0) >= min);
    }

    if (maxPrice) {
      const max = Number(maxPrice);
      if (!isNaN(max)) items = items.filter(i => (i.price || 0) <= max);
    }

    if (search) {
      const q = search.toLowerCase().trim();
      items = items.filter(i =>
        (i.title && i.title.toLowerCase().includes(q)) ||
        (i.description && i.description.toLowerCase().includes(q)) ||
        (i.location && i.location.toLowerCase().includes(q)) ||
        (i.subCategory && i.subCategory.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.json({
      success: true,
      count: items.length,
      items
    });
  } catch (err) {
    console.error('[ResaleController] getAllResaleItems error:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching resale items' });
  }
};

// GET /api/resale/:id
exports.getResaleItemById = (req, res) => {
  try {
    ensureResaleCollection();
    const item = (db.data.resaleItems || []).find(i => i.id === req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Resale item not found' });
    }
    // Increment view count
    item.viewsCount = (item.viewsCount || 0) + 1;
    db.save();

    return res.json({ success: true, item });
  } catch (err) {
    console.error('[ResaleController] getResaleItemById error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/resale
exports.createResaleItem = (req, res) => {
  try {
    ensureResaleCollection();
    const {
      title,
      subCategory,
      price,
      isNegotiable,
      condition,
      description,
      images,
      sellerName,
      sellerPhone,
      sellerWhatsapp,
      location,
      district,
      mandal,
      village
    } = req.body;

    if (!title || !price || !sellerPhone) {
      return res.status(400).json({
        success: false,
        message: 'Title, expected selling price, and seller phone are required'
      });
    }

    const newItem = {
      id: `resale_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: title.trim(),
      category: 'cat_buy_sell',
      categoryName: 'Buy & Sell (Resale)',
      subCategory: subCategory || 'General Items',
      price: Number(price) || 0,
      isNegotiable: isNegotiable !== undefined ? Boolean(isNegotiable) : true,
      condition: condition || 'Good Condition',
      description: (description || '').trim(),
      images: Array.isArray(images) && images.length > 0 ? images : [
        'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=800&auto=format&fit=crop&q=80'
      ],
      sellerName: sellerName || 'Verified Citizen',
      sellerPhone: sellerPhone.trim(),
      sellerWhatsapp: sellerWhatsapp ? sellerWhatsapp.trim() : sellerPhone.trim(),
      location: location || 'Chodavaram, Anakapalli',
      district: district || 'Anakapalli',
      mandal: mandal || 'Chodavaram',
      village: village || 'Chodavaram Town',
      status: 'available',
      postedBy: 'customer',
      viewsCount: 0,
      isApproved: true,
      createdAt: new Date().toISOString()
    };

    db.data.resaleItems.unshift(newItem);
    db.save();

    // Trigger Real-Time Customer Push Notification!
    const io = req.app.get('io');
    createNotificationInternal({
      title: `🤝 New Resale Item: ${newItem.title}`,
      message: `₹${newItem.price.toLocaleString('en-IN')} (${newItem.condition}) - Available now in ${newItem.location}!`,
      type: 'new_product',
      imageUrl: newItem.images[0] || '',
      targetScreen: 'buy_sell',
      targetId: newItem.id
    }, io);

    return res.status(201).json({
      success: true,
      message: 'Item listed for sale successfully!',
      item: newItem
    });
  } catch (err) {
    console.error('[ResaleController] createResaleItem error:', err);
    return res.status(500).json({ success: false, message: 'Server error creating listing' });
  }
};

// PATCH /api/resale/:id/status
exports.updateResaleStatus = (req, res) => {
  try {
    ensureResaleCollection();
    const item = (db.data.resaleItems || []).find(i => i.id === req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Resale item not found' });
    }
    const { status } = req.body;
    if (status) {
      item.status = status;
      db.save();
    }
    return res.json({ success: true, message: `Status updated to ${status}`, item });
  } catch (err) {
    console.error('[ResaleController] updateResaleStatus error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE /api/resale/:id
exports.deleteResaleItem = (req, res) => {
  try {
    ensureResaleCollection();
    const index = (db.data.resaleItems || []).findIndex(i => i.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Resale item not found' });
    }
    const removed = db.data.resaleItems.splice(index, 1);
    db.save();
    return res.json({ success: true, message: 'Item deleted successfully', item: removed[0] });
  } catch (err) {
    console.error('[ResaleController] deleteResaleItem error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

