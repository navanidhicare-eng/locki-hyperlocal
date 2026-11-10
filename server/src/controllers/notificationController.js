const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../data/loki_db.json');

function readDb() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('[NotificationController] Error reading DB:', err);
    return {};
  }
}

function writeDb(db) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[NotificationController] Error writing DB:', err);
    return false;
  }
}

function ensureNotifications(db) {
  if (!Array.isArray(db.notifications)) {
    db.notifications = [
      {
        id: 'notif_welcome',
        type: 'promo',
        title: '🎉 Welcome to Locki Hyperlocal!',
        message: 'Book local home services, store rentals & daily kirana with 0% platform fee.',
        imageUrl: '',
        targetScreen: 'explore',
        targetId: '',
        createdAt: new Date().toISOString()
      }
    ];
    writeDb(db);
  }
  return db.notifications;
}

// Internal helper for other controllers
function createNotificationInternal(notifData, io) {
  try {
    const db = readDb();
    ensureNotifications(db);

    const newNotif = {
      id: `notif_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
      type: notifData.type || 'info', // 'new_service' | 'new_product' | 'promo'
      title: notifData.title || 'Locki Update',
      message: notifData.message || notifData.body || '',
      imageUrl: notifData.imageUrl || '',
      targetScreen: notifData.targetScreen || 'explore',
      targetId: notifData.targetId || '',
      createdAt: new Date().toISOString()
    };

    db.notifications.unshift(newNotif);
    // Keep last 100 notifications
    if (db.notifications.length > 100) {
      db.notifications = db.notifications.slice(0, 100);
    }
    writeDb(db);

    if (io) {
      io.emit('customer_notification', newNotif);
      console.log(`[Notification] Broadcasted via Socket: "${newNotif.title}"`);
    }

    return newNotif;
  } catch (e) {
    console.error('[Notification] Error creating internal notification:', e);
    return null;
  }
}

exports.createNotificationInternal = createNotificationInternal;

// GET /api/notifications/customer
exports.getNotifications = (req, res) => {
  try {
    const db = readDb();
    const notifs = ensureNotifications(db);

    const since = req.query.since;
    let filtered = notifs;
    if (since) {
      const sinceDate = new Date(since);
      if (!isNaN(sinceDate.getTime())) {
        filtered = notifs.filter(n => new Date(n.createdAt) > sinceDate);
      }
    }

    return res.json({
      success: true,
      count: filtered.length,
      notifications: filtered
    });
  } catch (err) {
    console.error('[Notification] getNotifications error:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching notifications' });
  }
};

// POST /api/notifications/broadcast
exports.createNotification = (req, res) => {
  try {
    const { title, message, body, type, imageUrl, targetScreen, targetId } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, message: 'Notification title is required' });
    }

    const io = req.app.get('io');
    const newNotif = createNotificationInternal({
      title,
      message: message || body || '',
      type: type || 'promo',
      imageUrl,
      targetScreen,
      targetId
    }, io);

    return res.status(201).json({
      success: true,
      message: 'Notification broadcast successfully to all customers',
      notification: newNotif
    });
  } catch (err) {
    console.error('[Notification] createNotification error:', err);
    return res.status(500).json({ success: false, message: 'Server error creating notification' });
  }
};

