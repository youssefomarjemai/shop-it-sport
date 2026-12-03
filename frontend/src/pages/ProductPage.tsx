
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { fetchProduct } from '../api/products';
import { getErrorMessage } from '../api/client';
import { useCart } from '../context/useCart';
import { formatPrice } from '../lib/format';
import type { Product } from '../types';
import Hologram3D from '../components/Hologram3D';
import { productModel } from '../lib/productModels';

interface Result {
    product?: Product;
    error?: string;
    notFound?: boolean;
}

const API_BASE_URL = (
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/api\/?$/, '');

function resolveModelUrl(model3D?: string): string | undefined {
    if (!model3D) return undefined;

    if (/^https?:\/\//i.test(model3D)) {
        return model3D;
    }

    return `${API_BASE_URL}/${model3D.replace(/^\/+/, '')}`;
}

function ProductDetail({ id }: { id: string }) {
    const {
        cart,
        addItem,
        error: cartError,
        clearError,
    } = useCart();

    const [result, setResult] = useState<Result | null>(null);
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [added, setAdded] = useState(false);

    useEffect(() => {
        let cancelled = false;

        fetchProduct(id)
            .then((product) => {
                if (!cancelled) {
                    setResult({ product });
                }
            })
            .catch((err) => {
                if (cancelled) return;

                const status = axios.isAxiosError(err)
                    ? err.response?.status
                    : undefined;

                setResult(
                    status === 404 || status === 400
                        ? { notFound: true }
                        : { error: getErrorMessage(err) }
                );
            });

        return () => {
            cancelled = true;
        };
    }, [id]);

    if (!result) {
        return <p className="muted">Chargement du produit…</p>;
    }

    if (result.notFound) {
        return (
            <section>
                <Link to="/" className="back-link">
                    ← Retour au catalogue
                </Link>
                <h1>Produit introuvable</h1>
                <p className="muted">
                    Ce produit n’existe pas ou n’est plus disponible.
                </p>
            </section>
        );
    }

    if (result.error || !result.product) {
        return (
            <section>
                <Link to="/" className="back-link">
                    ← Retour au catalogue
                </Link>
                <p className="alert error" role="alert">
                    Impossible de charger le produit : {result.error}
                </p>
            </section>
        );
    }

    const { product } = result;

    // Priorité au fichier GLB uploadé depuis l'administration.
    // Sinon, utiliser les anciens modèles prédéfinis.
    const model =
        resolveModelUrl(product.model3D) ||
        productModel(product.name);

    const inCart =
        cart?.items.find(
            (item) => item.product._id === product._id
        )?.quantity ?? 0;

    const available = Math.max(product.stock - inCart, 0);
    const selected = Math.min(quantity, Math.max(available, 1));

    const handleAdd = async () => {
        if (adding || available === 0) return;

        setAdding(true);
        setAdded(false);

        try {
            const success = await addItem(product._id, selected);

            if (success) {
                setQuantity(1);
                setAdded(true);

                window.setTimeout(() => setAdded(false), 2000);
            }
        } finally {
            setAdding(false);
        }
    };

    return (
        <section>
            <Link to="/" className="back-link">
                ← Retour au catalogue
            </Link>

            <div className="detail">
                <div className="detail-media">
                    {model ? (
                        <Hologram3D
                            src={model}
                            alt={product.name}
                            poster={product.image || undefined}
                        />
                    ) : product.image ? (
                        <img
                            src={product.image}
                            alt={product.name}
                            width="800"
                            height="800"
                            fetchPriority="high"
                            decoding="async"
                        />
                    ) : (
                        <span>{product.name.charAt(0)}</span>
                    )}
                </div>

                <div className="detail-info">
                    <span className="badge category">
                        {product.category}
                    </span>

                    <h1>{product.name}</h1>

                    <p className="price detail-price">
                        {formatPrice(product.price)}
                    </p>

                    <p>{product.description}</p>

                    {product.stock === 0 ? (
                        <p className="badge out">Rupture de stock</p>
                    ) : (
                        <p className="muted">
                            {product.stock} en stock
                            {inCart > 0 &&
                                ` · ${inCart} déjà dans votre panier`}
                        </p>
                    )}

                    {cartError && (
                        <p className="alert error" role="alert">
                            {cartError}{' '}
                            <button
                                className="link-button"
                                onClick={clearError}
                            >
                                Fermer
                            </button>
                        </p>
                    )}

                    <div className="detail-actions">
                        <div
                            className="qty"
                            role="group"
                            aria-label="Quantité"
                        >
                            <button
                                className="btn secondary"
                                aria-label="Diminuer la quantité"
                                disabled={selected <= 1}
                                onClick={() => setQuantity(selected - 1)}
                            >
                                −
                            </button>

                            <span aria-live="polite">{selected}</span>

                            <button
                                className="btn secondary"
                                aria-label="Augmenter la quantité"
                                disabled={selected >= available}
                                onClick={() => setQuantity(selected + 1)}
                            >
                                +
                            </button>
                        </div>

                        <button
                            className="btn"
                            disabled={available === 0 || adding}
                            onClick={() => void handleAdd()}
                        >
                            {available === 0
                                ? product.stock === 0
                                    ? 'Rupture de stock'
                                    : 'Stock maximal atteint'
                                : adding
                                    ? 'Ajout en cours…'
                                    : added
                                        ? 'Ajouté au panier ✓'
                                        : 'Ajouter au panier'}
                        </button>
                    </div>

                    {added && (
                        <p className="alert success" role="status">
                            Produit ajouté au panier.{' '}
                            <Link to="/cart">Voir le panier</Link>
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function ProductPage() {
    const { id = '' } = useParams();

    return <ProductDetail key={id} id={id} />;
}
