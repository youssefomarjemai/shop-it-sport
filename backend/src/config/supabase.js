
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;
const bucket = process.env.SUPABASE_BUCKET || 'shop-it-sport-media';

if (!supabaseUrl || !supabaseKey) {
    throw new Error(
        'Configuration Supabase manquante : vérifiez SUPABASE_URL et SUPABASE_SECRET_KEY.'
    );
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function uploadFile(filePath, buffer, contentType) {
    const { error } = await supabase.storage
        .from(bucket)
        .upload(filePath, buffer, {
            contentType,
            upsert: false,
        });

    if (error) {
        throw new Error(`Erreur upload Supabase : ${error.message}`);
    }

    const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

    return data.publicUrl;
}

async function deleteFile(filePath) {
    const { error } = await supabase.storage
        .from(bucket)
        .remove([filePath]);

    if (error) {
        throw new Error(`Erreur suppression Supabase : ${error.message}`);
    }
}

async function deletePublicFile(publicUrl) {
    if (typeof publicUrl !== 'string') return;

    const marker = `/storage/v1/object/public/${bucket}/`;
    const markerIndex = publicUrl.indexOf(marker);

    // Ne pas toucher aux anciennes URLs locales ou externes.
    if (markerIndex === -1) return;

    let filePath;

    try {
        filePath = decodeURIComponent(
            publicUrl.slice(markerIndex + marker.length)
        );
    } catch {
        return;
    }

    // Autoriser uniquement les fichiers du dossier models ou videos.
    if (
        !filePath.startsWith('models/') &&
        !filePath.startsWith('videos/')
    ) {
        return;
    }

    if (filePath.split('/').includes('..')) return;

    await deleteFile(filePath);
}

module.exports = {
    uploadFile,
    deleteFile,
    deletePublicFile,
};
