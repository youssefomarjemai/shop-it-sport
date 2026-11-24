const express = require('express');
const { requireSession } = require('../middleware/session');
const {
    getCart,
    addItem,
    updateItem,
    removeItem,
    clearCart,
} = require('../controllers/cartController');

const router = express.Router();

router.use(requireSession);

router.get('/', getCart);
router.delete('/', clearCart);
router.post('/items', addItem);
router.patch('/items/:productId', updateItem);
router.delete('/items/:productId', removeItem);

module.exports = router;