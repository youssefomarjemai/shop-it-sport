
import { useEffect, useRef, useState } from 'react';
import {
    fetchSports,
    createSport,
    updateSport,
    deleteSport,
    type Sport,
} from '../api/sports';
import { getErrorMessage } from '../api/client';

export default function AdminSportsPage() {
    const [sports, setSports] = useState<Sport[]>([]);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [video, setVideo] = useState<File | null>(null);
    const [editingSport, setEditingSport] = useState<Sport | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const videoInput = useRef<HTMLInputElement>(null);

    const loadSports = async () => {
        setLoading(true);
        setError('');

        try {
            setSports(await fetchSports());
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        fetchSports()
            .then((result) => {
                if (!cancelled) {
                    setSports(result);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(getErrorMessage(err));
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const resetForm = () => {
        setName('');
        setDescription('');
        setVideo(null);
        setEditingSport(null);

        if (videoInput.current) {
            videoInput.current.value = '';
        }
    };

    const handleEdit = (sport: Sport) => {
        setEditingSport(sport);
        setName(sport.name);
        setDescription(sport.description);
        setVideo(null);
        setSuccess('');
        setError('');

        if (videoInput.current) {
            videoInput.current.value = '';
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');

        try {
            if (editingSport) {
                await updateSport(
                    editingSport._id,
                    { name, description },
                    video
                );
                setSuccess('Sport modifié avec succès.');
            } else {
                if (!video) {
                    setError('Veuillez sélectionner une vidéo.');
                    setSaving(false);
                    return;
                }

                await createSport({ name, description }, video);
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
            `Voulez-vous vraiment supprimer le sport "${sport.name}" et sa vidéo ? Cette action est irréversible.`
        );

        if (!confirmed) return;

        setError('');
        setSuccess('');

        try {
            await deleteSport(sport._id);
            setSports((current) =>
                current.filter((item) => item._id !== sport._id)
            );

            if (editingSport?._id === sport._id) {
                resetForm();
            }

            setSuccess(`${sport.name} a été supprimé.`);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const videoBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? '';

    return (
        <section className="admin-page sport-management-page">
            <div className="admin-heading">
                <div>
                    <span className="admin-eyebrow">ADMINISTRATION</span>
                    <h1>Gestion des sports</h1>
                    <p>
                        Ajoutez des sports et gérez leurs vidéos d'arrière-plan.
                    </p>
                </div>

                <div className="admin-count">
                    <strong>{sports.length}</strong>
                    <span>Sports enregistrés</span>
                </div>
            </div>

            {error && (
                <div className="admin-message admin-error">{error}</div>
            )}

            {success && (
                <div className="admin-message admin-success">{success}</div>
            )}

            <div className="admin-content">
                <section className="admin-panel">
                    <h2>
                        {editingSport ? 'Modifier un sport' : 'Ajouter un sport'}
                    </h2>

                    <form className="admin-form" onSubmit={handleSubmit}>
                        <label>
                            Nom du sport
                            <input
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="Ex : Basketball"
                                required
                                maxLength={60}
                            />
                        </label>

                        <label>
                            Description
                            <textarea
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                placeholder="Présentez ce sport..."
                                rows={4}
                                required
                                maxLength={500}
                            />
                        </label>

                        <label>
                            Vidéo d'arrière-plan
                            <input
                                ref={videoInput}
                                type="file"
                                accept="video/mp4,video/webm,.mp4,.webm"
                                required={!editingSport}
                                onChange={(event) =>
                                    setVideo(event.target.files?.[0] ?? null)
                                }
                            />
                            <small>
                                Formats acceptés : MP4 et WebM. Taille maximale : 100 Mo.
                            </small>
                        </label>

                        {editingSport && (
                            <p className="muted">
                                Laisse le champ vidéo vide pour conserver la vidéo actuelle.
                            </p>
                        )}

                        {video && (
                            <video
                                className="sport-video-preview"
                                src={URL.createObjectURL(video)}
                                controls
                                muted
                            />
                        )}

                        <div className="admin-form-actions">
                            <button type="submit" disabled={saving}>
                                {saving
                                    ? 'Enregistrement...'
                                    : editingSport
                                        ? 'Enregistrer les modifications'
                                        : 'Ajouter le sport'}
                            </button>

                            {editingSport && (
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
                </section>

                <section className="admin-panel">
                    <div className="admin-list-heading">
                        <div>
                            <h2>Sports existants</h2>
                            <p>Gérez les sports enregistrés.</p>
                        </div>

                        <button
                            type="button"
                            className="admin-refresh"
                            onClick={() => void loadSports()}
                            disabled={loading}
                        >
                            Actualiser
                        </button>
                    </div>

                    {loading ? (
                        <p>Chargement des sports...</p>
                    ) : sports.length === 0 ? (
                        <p>Aucun sport enregistré.</p>
                    ) : (
                        <div className="admin-sports-list">
                            {sports.map((sport) => (
                                <article className="admin-sport-card" key={sport._id}>
                                    <div className="admin-sport-info">
                                        <div>
                                            <h3>{sport.name}</h3>
                                            <p>{sport.description}</p>
                                            <small>{sport.slug}</small>
                                        </div>

                                        <video
                                            src={`${videoBaseUrl}${sport.videoUrl}`}
                                            controls
                                            muted
                                            preload="metadata"
                                        />
                                    </div>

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
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </section>
    );
}
