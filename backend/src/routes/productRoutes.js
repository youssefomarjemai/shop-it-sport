const express = require('express');

const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} = require('../controllers/productController');

const { requireAuth, requireAdmin } = require('../middleware/auth');
const uploadProductFiles = require('../middleware/uploadImage');

const router = express.Router();

// Routes publiques
router.get('/', getProducts);
router.get('/:id', getProductById);

// Routes administrateur uniquement
router.post(
    '/',
    requireAuth,
    requireAdmin,
    uploadProductFiles,
    createProduct
);

router.put(
    '/:id',
    requireAuth,
    requireAdmin,
    uploadProductFiles,
    updateProduct
);

router.delete('/:id', requireAuth, requireAdmin, deleteProduct);

module.exports = router;