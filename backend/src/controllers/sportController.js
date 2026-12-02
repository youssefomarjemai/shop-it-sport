const Sport = require('../models/Sport');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const UPLOAD_DIR = path.resolve(__dirname, '../../uploads/videos');

function createSlug(name) {
    return name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

function validateVideo(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
        return false;
    }

    // MP4 : signature "ftyp" à l'offset 4
    const isMp4 = buffer.toString('ascii', 4, 8) === 'ftyp';

    // WebM : signature EBML
    const isWebm =
        buffer[0] === 0x1A &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xDF &&
        buffer[3] === 0xA3;

    return isMp4 || isWebm;
}

async function saveVideo(file) {
    if (!file) {
        throw new Error('Veuillez sélectionner une vidéo.');
    }

    if (!validateVideo(file.buffer)) {
        throw new Error('Le fichier vidéo semble invalide.');
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const extension =
        file.mimetype === 'video/webm' ? '.webm' : '.mp4';

    const filename = `${crypto.randomUUID()}${extension}`;
    const filePath = path.join(UPLOAD_DIR, filename);

    await fs.writeFile(filePath, file.buffer, { flag: 'wx' });

    return `/uploads/videos/${filename}`;
}

async function deleteVideoFile(videoUrl) {
    if (!videoUrl || !videoUrl.startsWith('/uploads/videos/')) {
        return;
    }

    const filename = path.basename(videoUrl);

    if (!filename || filename === '.' || filename === '..') {
        return;
    }

    const filePath = path.join(UPLOAD_DIR, filename);

    try {
        await fs.unlink(filePath);
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Erreur suppression vidéo :', error.message);
        }
    }
}

// GET /api/sports
exports.getSports = async (req, res, next) => {
    try {
        const sports = await Sport.find()
            .select('name slug description videoUrl createdAt')
            .sort({ name: 1 })
            .lean();

        res.json(sports);
    } catch (error) {
        next(error);
    }
};

// POST /api/sports
exports.createSport = async (req, res, next) => {
    let videoUrl;

    try {
        const { name, description } = req.body;

        if (!name || !description) {
            return res.status(400).json({
                message: 'Le nom et la description sont obligatoires.',
            });
        }

        const cleanName = name.trim();
        const slug = createSlug(cleanName);

        if (!slug) {
            return res.status(400).json({
                message: 'Nom de sport invalide.',
            });
        }

        const existingSport = await Sport.findOne({ slug });

        if (existingSport) {
            return res.status(409).json({
                message: 'Ce sport existe déjà.',
            });
        }

        videoUrl = await saveVideo(req.file);

        const sport = await Sport.create({
            name: cleanName,
            slug,
            description: description.trim(),
            videoUrl,
        });

        res.status(201).json(sport);
    } catch (error) {
        if (videoUrl) {
            await deleteVideoFile(videoUrl);
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Ce sport existe déjà.',
            });
        }

        if (
            error.message === 'Veuillez sélectionner une vidéo.' ||
            error.message === 'Le fichier vidéo semble invalide.'
        ) {
            return res.status(400).json({ message: error.message });
        }

        next(error);
    }
};

// PUT /api/sports/:id
exports.updateSport = async (req, res, next) => {
    let newVideoUrl;

    try {
        const sport = await Sport.findById(req.params.id);

        if (!sport) {
            return res.status(404).json({
                message: 'Sport introuvable.',
            });
        }

        const { name, description } = req.body;

        if (name !== undefined) {
            const cleanName = name.trim();
            const newSlug = createSlug(cleanName);

            const duplicate = await Sport.findOne({
                slug: newSlug,
                _id: { $ne: sport._id },
            });

            if (duplicate) {
                return res.status(409).json({
                    message: 'Un autre sport possède déjà ce nom.',
                });
            }

            sport.name = cleanName;
            sport.slug = newSlug;
        }

        if (description !== undefined) {
            sport.description = description.trim();
        }

        const oldVideoUrl = sport.videoUrl;

        if (req.file) {
            newVideoUrl = await saveVideo(req.file);
            sport.videoUrl = newVideoUrl;
        }

        await sport.save();

        // Supprimer l'ancienne vidéo seulement après la sauvegarde.
        if (newVideoUrl && oldVideoUrl !== newVideoUrl) {
            await deleteVideoFile(oldVideoUrl);
        }

        res.json(sport);
    } catch (error) {
        if (newVideoUrl) {
            await deleteVideoFile(newVideoUrl);
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Ce sport existe déjà.',
            });
        }

        next(error);
    }
};

// DELETE /api/sports/:id
exports.deleteSport = async (req, res, next) => {
    try {
        const sport = await Sport.findById(req.params.id);

        if (!sport) {
            return res.status(404).json({
                message: 'Sport introuvable.',
            });
        }

        const videoUrl = sport.videoUrl;

        await sport.deleteOne();
        await deleteVideoFile(videoUrl);

        res.json({
            message: 'Sport supprimé avec succès.',
        });
    } catch (error) {
        next(error);
    }
};