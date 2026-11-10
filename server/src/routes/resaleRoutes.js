const express = require('express');
const router = express.Router();
const resaleController = require('../controllers/resaleController');

// GET /api/resale - List all resale items
router.get('/', resaleController.getAllResaleItems);

// GET /api/resale/:id - Get single item
router.get('/:id', resaleController.getResaleItemById);

// POST /api/resale - Post a used item
router.post('/', resaleController.createResaleItem);

// PATCH /api/resale/:id/status - Update status (sold/available)
router.patch('/:id/status', resaleController.updateResaleStatus);

// DELETE /api/resale/:id - Remove item
router.delete('/:id', resaleController.deleteResaleItem);

module.exports = router;

