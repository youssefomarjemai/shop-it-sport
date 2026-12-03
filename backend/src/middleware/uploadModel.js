
const multer = require('multer');

const uploadModel = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 45 * 1024 * 1024,
        files: 1,
    },

    fileFilter: (req, file, callback) => {
        const extension = file.originalname.toLowerCase().endsWith('.glb');

        const acceptedMimeTypes = [
            'model/gltf-binary',
            'application/octet-stream',
        ];

        if (!extension || !acceptedMimeTypes.includes(file.mimetype)) {
            const error = new Error(
                'Format invalide : veuillez sélectionner un fichier GLB.'
            );
            error.status = 400;
            return callback(error);
        }

        callback(null, true);
    },
});

module.exports = uploadModel;
