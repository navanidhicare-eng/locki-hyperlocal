const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');

// GET /api/search?q=query
router.get('/', searchController.smartSearch);

module.exports = router;

