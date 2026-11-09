const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');

router.get('/', notificationController.getNotifications);
router.get('/customer', notificationController.getNotifications);
router.post('/broadcast', notificationController.createNotification);

module.exports = router;

