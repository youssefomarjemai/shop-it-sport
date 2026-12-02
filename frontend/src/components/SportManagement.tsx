
import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import {
    createSport,
    deleteSport,
    fetchSports,
    updateSport,
} from '../api/sports';

import type { Sport } from '../api/sports';
import { getErrorMessage } from '../api/client';

const MAX_VIDEO_SIZE = 100 * 1024 * 1024;

const emptyForm = {
    name: '',
    description: '',
};

function resolveVideoUrl(url: string) {
    if (/^https?:\/\//i.test(url)) return url;

    const apiBase = (
        import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
    ).replace(/\/api\/?$/, '');

    return `${apiBase}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function SportManagement() {
    const [sports, setSports] = useState<Sport[]>([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const loadSports = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            setSports(await fetchSports());
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        fetchSports()
            .then((result) => {
                if (!cancelled) setSports(result);
            })
            .catch((err) => {
                if (!cancelled) setError(getErrorMessage(err));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!previewUrl) return;

        return () => URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    const handleVideoChange = (
        event: ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];

        if (!file) return;

        setError('');
        setSuccess('');

        const validExtension = /\.(mp4|webm)$/i.test(file.name);
        const validMime = ['video/mp4', 'video/webm'].includes(file.type);

        if (!validExtension || !validMime) {
            setError('Sélectionne une vidéo MP4 ou WebM.');
            event.target.value = '';
            return;
        }

        if (file.size > MAX_VIDEO_SIZE) {
            setError('La vidéo ne doit pas dépasser 100 Mo.');
            event.target.value = '';
            return;
        }

        setVideoFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const resetForm = () => {
        setForm(emptyForm);
        setEditingId(null);
        setVideoFile(null);
        setPreviewUrl('');
        setError('');

        const input = document.getElementById(
            'sport-video'
        ) as HTMLInputElement | null;

        if (input) input.value = '';
    };

    const handleEdit = (sport: Sport) => {
        setEditingId(sport._id);
        setForm({
            name: sport.name,
            description: sport.description,
        });

        setVideoFile(null);
        setPreviewUrl('');
        setError('');
        setSuccess('');

        document.getElementById('sport-management')
            ?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!editingId && !videoFile) {
            setError('Une vidéo est obligatoire pour créer un sport.');
            return;
        }

        setSaving(true);
        setError('');
        setSuccess('');

        try {
            if (editingId) {
                await updateSport(editingId, form, videoFile);
                setSuccess('Sport modifié avec succès.');
            } else {
                await createSport(form, videoFile!);
                setSuccess('Sport ajouté avec succès.');
            }

            resetForm();
            await loadSports();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (sport: Sport) => {
        const confirmed = window.confirm(
            `Supprimer le sport "${sport.name}" et sa vidéo ?`
        );

        if (!confirmed) return;

        setError('');
        setSuccess('');

        try {
            await deleteSport(sport._id);

            if (editingId === sport._id) {
                resetForm();
            }

            setSuccess('Sport supprimé avec succès.');
            await loadSports();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const editingSport = sports.find(
        (sport) => sport._id === editingId
    );

    const currentVideoUrl = editingSport
        ? resolveVideoUrl(editingSport.videoUrl)
        : '';

    const displayedVideo = previewUrl || currentVideoUrl;

    return (
        <section
            id="sport-management"
            className="admin-panel sport-management"
        >
            <div className="admin-list-heading">
                <div>
                    <h2>Gestion des sports</h2>
                    <p>
                        Ajoutez un sport et choisissez sa vidéo
                        d'arrière-plan.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-refresh"
                    onClick={() => void loadSports()}
                >
                    Actualiser
                </button>
            </div>

            {error && (
                <div className="admin-message admin-error">{error}</div>
            )}

            {success && (
                <div className="admin-message admin-success">{success}</div>
            )}

            <form className="admin-form" onSubmit={handleSubmit}>
                <label>
                    Nom du sport
                    <input
                        value={form.name}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                name: event.target.value,
                            }))
                        }
                        minLength={2}
                        maxLength={60}
                        required
                        placeholder="Ex : Basketball"
                    />
                </label>

                <label>
                    Description
                    <textarea
                        value={form.description}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                description: event.target.value,
                            }))
                        }
                        maxLength={500}
                        rows={3}
                        required
                        placeholder="Présentation de ce sport..."
                    />
                </label>

                <div className="admin-model-upload">
                    <label htmlFor="sport-video">
                        Vidéo d'arrière-plan (MP4 ou WebM)
                    </label>

                    <input
                        id="sport-video"
                        type="file"
                        accept="video/mp4,video/webm,.mp4,.webm"
                        onChange={handleVideoChange}
                    />

                    <small>
                        Taille maximale : 100 Mo.
                        {editingId
                            ? ' Laissez vide pour conserver la vidéo actuelle.'
                            : ' Une vidéo est obligatoire.'}
                    </small>

                    {videoFile && (
                        <p className="admin-model-filename">
                            Vidéo sélectionnée : {videoFile.name}
                        </p>
                    )}

                    {displayedVideo && (
                        <div className="sport-video-preview">
                            <p>Aperçu de la vidéo</p>
                            <video
                                key={displayedVideo}
                                src={displayedVideo}
                                controls
                                muted
                                playsInline
                                className="sport-video-preview-player"
                            />
                        </div>
                    )}
                </div>

                <div className="admin-form-actions">
                    <button type="submit" disabled={saving}>
                        {saving
                            ? 'Enregistrement...'
                            : editingId
                                ? 'Enregistrer les modifications'
                                : 'Ajouter le sport'}
                    </button>

                    {editingId && (
                        <button
                            type="button"
                            className="admin-cancel"
                            onClick={resetForm}
                        >
                            Annuler
                        </button>
                    )}
                </div>
            </form>

            <div className="sport-management-list">
                <h3>Sports enregistrés ({sports.length})</h3>

                {loading ? (
                    <p className="muted">Chargement des sports...</p>
                ) : sports.length === 0 ? (
                    <p className="muted">
                        Aucun sport enregistré dans la base.
                    </p>
                ) : (
                    <div className="sport-management-grid">
                        {sports.map((sport) => (
                            <article
                                className="sport-management-card"
                                key={sport._id}
                            >
                                <video
                                    src={resolveVideoUrl(sport.videoUrl)}
                                    muted
                                    playsInline
                                    preload="metadata"
                                />

                                <div className="sport-management-card-content">
                                    <h4>{sport.name}</h4>
                                    <p>{sport.description}</p>
                                    <small>Catégorie : {sport.slug}</small>

                                    <div className="admin-actions">
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(sport)}
                                        >
                                            Modifier
                                        </button>

                                        <button
                                            type="button"
                                            className="admin-delete"
                                            onClick={() => void handleDelete(sport)}
                                        >
                                            Supprimer
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
