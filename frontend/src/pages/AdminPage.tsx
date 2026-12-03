
import { createElement, useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import {
    createProduct,
    deleteProduct,
    fetchProducts,
    updateProduct,
} from '../api/products';

import type { ProductPayload } from '../api/products';
import type { Product } from '../types';
import { CATEGORIES } from '../types';
import { getErrorMessage } from '../api/client';
import { fetchSports } from '../api/sports';
import type { Sport } from '../api/sports';

const MAX_MODEL_SIZE = 30 * 1024 * 1024;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const emptyForm = (): ProductPayload => ({
    name: '',
    description: '',
    price: 0,
    category: 'football',
    stock: 0,
    image: '',
});

const resolveModelUrl = (url: string) => {
    if (/^https?:\/\//i.test(url)) return url;

    const apiBase = (
        import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
    ).replace(/\/api\/?$/, '');

    return `${apiBase}${url.startsWith('/') ? '' : '/'}${url}`;
};

export default function AdminPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [form, setForm] = useState<ProductPayload>(emptyForm());
    const [editingId, setEditingId] = useState<string | null>(null);
    const [modelFile, setModelFile] = useState<File | null>(null);
    const [modelPreviewUrl, setModelPreviewUrl] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [sports, setSports] = useState<Sport[]>([]);

    useEffect(() => {
        let cancelled = false;

        fetchSports()
            .then((result) => {
                if (!cancelled) setSports(result);
            })
            .catch((err) => {
                if (!cancelled) {
                    console.error('Erreur de chargement des sports :', err);
                }
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const productCategories = [
        ...CATEGORIES.map((category) => ({
            value: category,
            label: category.charAt(0).toUpperCase() + category.slice(1),
        })),
        ...sports
            .filter(
                (sport) =>
                    !CATEGORIES.includes(
                        sport.slug as typeof CATEGORIES[number]
                    )
            )
            .map((sport) => ({
                value: sport.slug,
                label: sport.name,
            })),
    ];

    const loadProducts = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const result = await fetchProducts({ page: 1, limit: 50 });
            setProducts(result.data);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        fetchProducts({ page: 1, limit: 50 })
            .then((result) => {
                if (!cancelled) setProducts(result.data);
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
        if (!modelPreviewUrl) return;

        return () => URL.revokeObjectURL(modelPreviewUrl);
    }, [modelPreviewUrl]);

    useEffect(() => {
        if (!imagePreviewUrl) return;

        return () => URL.revokeObjectURL(imagePreviewUrl);
    }, [imagePreviewUrl]);

    const handleChange = (
        event: ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]:
                name === 'price' || name === 'stock'
                    ? Number(value)
                    : value,
        }));
    };

    const handleModelChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];

        if (!file) return;

        setError('');
        setSuccess('');

        if (!file.name.toLowerCase().endsWith('.glb')) {
            setError('Format invalide : sélectionne un fichier .glb.');
            event.target.value = '';
            return;
        }

        if (file.size > MAX_MODEL_SIZE) {
            setError('Le modèle 3D ne doit pas dépasser 30 Mo.');
            event.target.value = '';
            return;
        }

        setModelFile(file);
        setModelPreviewUrl(URL.createObjectURL(file));
    };

    const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const validExtension = /\.(jpe?g|png|webp)$/i.test(file.name);
        const validMime = ['image/jpeg', 'image/png', 'image/webp'].includes(
            file.type
        );

        if (!validExtension || !validMime) {
            setError('Format invalide : sélectionne une image JPG, PNG ou WEBP.');
            event.target.value = '';
            return;
        }

        if (file.size > MAX_IMAGE_SIZE) {
            setError('L’image ne doit pas dépasser 5 Mo.');
            event.target.value = '';
            return;
        }

        setError('');
        setImageFile(file);
        setImagePreviewUrl(URL.createObjectURL(file));
    };

    const resetForm = () => {
        setForm(emptyForm());
        setEditingId(null);
        setModelFile(null);
        setModelPreviewUrl('');
        setImageFile(null);
        setImagePreviewUrl('');
        setError('');

        const fileInput = document.getElementById(
            'model3D'
        ) as HTMLInputElement | null;

        if (fileInput) fileInput.value = '';

        const imageInput = document.getElementById(
            'imageFile'
        ) as HTMLInputElement | null;

        if (imageInput) imageInput.value = '';
    };

    const handleEdit = (product: Product) => {
        setEditingId(product._id);
        setForm({
            name: product.name,
            description: product.description,
            price: product.price,
            category: product.category,
            stock: product.stock,
            image: product.image || '',
        });

        setModelFile(null);
        setModelPreviewUrl('');
        setImageFile(null);
        setImagePreviewUrl('');
        setSuccess('');
        setError('');

        const imageInput = document.getElementById(
            'imageFile'
        ) as HTMLInputElement | null;

        if (imageInput) imageInput.value = '';

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setSaving(true);
        setError('');
        setSuccess('');

        try {
            if (editingId) {
                await updateProduct(editingId, form, modelFile, imageFile);
                setSuccess('Produit modifié avec succès.');
            } else {
                await createProduct(form, modelFile, imageFile);
                setSuccess('Produit ajouté avec succès.');
            }

            resetForm();
            await loadProducts();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (product: Product) => {
        const confirmed = window.confirm(
            `Voulez-vous vraiment supprimer "${product.name}" ?`
        );

        if (!confirmed) return;

        setError('');
        setSuccess('');

        try {
            await deleteProduct(product._id);

            if (editingId === product._id) {
                resetForm();
            }

            setSuccess('Produit supprimé avec succès.');
            await loadProducts();
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const editingProduct = products.find(
        (product) => product._id === editingId
    );

    const existingModelUrl = editingProduct?.model3D
        ? resolveModelUrl(editingProduct.model3D)
        : '';

    const displayedModelUrl = modelPreviewUrl || existingModelUrl;
    const displayedImageUrl = imagePreviewUrl || form.image;

    useEffect(() => {
        if (!displayedModelUrl) return;

        void import('@google/model-viewer').catch((err) => {
            console.error(
                'Erreur de chargement du visualiseur 3D :',
                err
            );
        });
    }, [displayedModelUrl]);

    return (
        <section className="admin-page">
            <div className="admin-heading">
                <div>
                    <p className="admin-eyebrow">ESPACE ADMINISTRATEUR</p>
                    <h1>Gestion des produits</h1>
                    <p>
                        Ajoutez, modifiez et gérez votre catalogue Shop-It Sport.
                    </p>
                </div>

                <div className="admin-count">
                    <strong>{products.length}</strong>
                    <span>Produits affichés</span>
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
                        {editingId ? 'Modifier le produit' : 'Ajouter un produit'}
                    </h2>

                    <form onSubmit={handleSubmit} className="admin-form">
                        <label>
                            Nom du produit
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                minLength={2}
                                maxLength={120}
                                required
                                placeholder="Ex : Ballon de football"
                            />
                        </label>

                        <label>
                            Description
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                maxLength={2000}
                                required
                                rows={4}
                                placeholder="Description du produit..."
                            />
                        </label>

                        <div className="admin-form-row">
                            <label>
                                Prix
                                <input
                                    type="number"
                                    name="price"
                                    value={form.price}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                    required
                                />
                            </label>

                            <label>
                                Stock
                                <input
                                    type="number"
                                    name="stock"
                                    value={form.stock}
                                    onChange={handleChange}
                                    min="0"
                                    step="1"
                                    required
                                />
                            </label>
                        </div>

                        <label>
                            Catégorie
                            <select
                                name="category"
                                value={form.category}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        category: event.target.value,
                                    }))
                                }
                                required
                            >
                                {productCategories.map((category) => (
                                    <option
                                        key={category.value}
                                        value={category.value}
                                    >
                                        {category.label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            URL de l'image
                            <input
                                type="url"
                                name="image"
                                value={form.image}
                                onChange={handleChange}
                                placeholder="https://exemple.com/image.jpg"
                            />
                        </label>

                        <label htmlFor="imageFile">
                            Téléverser une image (JPG, JPEG, PNG ou WEBP)
                        </label>
                        <input
                            id="imageFile"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                            onChange={handleImageChange}
                        />
                        <small>
                            Taille maximale : 5 Mo. Laissez vide pour conserver l’URL d’image existante.
                        </small>

                        {imageFile && (
                            <p className="admin-model-filename">
                                Image sélectionnée : {imageFile.name}
                            </p>
                        )}

                        {displayedImageUrl && (
                            <img
                                className="admin-image-preview"
                                src={displayedImageUrl}
                                alt="Aperçu du produit"
                                width="320"
                                height="240"
                                loading="lazy"
                                decoding="async"
                            />
                        )}

                        <div className="admin-model-upload">
                            <label htmlFor="model3D">
                                Modèle 3D du produit (.glb)
                            </label>

                            <input
                                id="model3D"
                                type="file"
                                accept=".glb,model/gltf-binary"
                                onChange={handleModelChange}
                            />

                            <small>
                                Taille maximale : 30 Mo. Le modèle est facultatif.
                            </small>

                            {modelFile && (
                                <p className="admin-model-filename">
                                    Fichier sélectionné : {modelFile.name}
                                </p>
                            )}

                            {!modelFile && existingModelUrl && (
                                <p className="admin-model-filename">
                                    Un modèle 3D est déjà associé à ce produit.
                                </p>
                            )}

                            {displayedModelUrl && (
                                <div className="admin-model-preview">
                                    <p>Aperçu du modèle 3D</p>

                                    {createElement('model-viewer', {
                                        src: displayedModelUrl,
                                        alt: 'Aperçu du modèle 3D',
                                        'camera-controls': true,
                                        'auto-rotate': true,
                                        'shadow-intensity': '1',
                                        style: {
                                            width: '100%',
                                            height: '300px',
                                            background: '#111827',
                                            borderRadius: '12px',
                                        },
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="admin-form-actions">
                            <button type="submit" disabled={saving}>
                                {saving
                                    ? 'Enregistrement...'
                                    : editingId
                                        ? 'Enregistrer les modifications'
                                        : 'Ajouter un produit'}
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
                </section>

                <section className="admin-panel">
                    <div className="admin-list-heading">
                        <h2>Catalogue</h2>

                        <button
                            type="button"
                            className="admin-refresh"
                            onClick={() => void loadProducts()}
                        >
                            Actualiser
                        </button>
                    </div>

                    {loading ? (
                        <p className="muted">Chargement des produits...</p>
                    ) : products.length === 0 ? (
                        <p className="muted">Aucun produit trouvé.</p>
                    ) : (
                        <div className="admin-table-wrapper">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Produit</th>
                                        <th>Prix</th>
                                        <th>Stock</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {products.map((product) => (
                                        <tr key={product._id}>
                                            <td>
                                                <div className="admin-product-cell">
                                                    {product.image ? (
                                                        <img
                                                            src={product.image}
                                                            alt=""
                                                            width="43"
                                                            height="43"
                                                            loading="lazy"
                                                            decoding="async"
                                                        />
                                                    ) : (
                                                        <div className="admin-no-image">
                                                            {product.model3D ? '3D' : '—'}
                                                        </div>
                                                    )}

                                                    <div>
                                                        <strong>{product.name}</strong>
                                                        <small>
                                                            {product.category}
                                                            {product.model3D
                                                                ? ' · Modèle 3D'
                                                                : ''}
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>{product.price.toFixed(2)}</td>
                                            <td>{product.stock}</td>

                                            <td>
                                                <div className="admin-actions">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEdit(product)}
                                                    >
                                                        Modifier
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="admin-delete"
                                                        onClick={() =>
                                                            void handleDelete(product)
                                                        }
                                                    >
                                                        Supprimer
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </section>
    );
}
