import { useEffect, useState } from 'react';
import { fetchProducts } from '../api/products';
import { getErrorMessage } from '../api/client';
import { useCart } from '../context/useCart';
import { formatPrice } from '../lib/format';
import type { Product } from '../types';

export default function HomePage() {
    const { addItem, error: cartError, clearError } = useCart();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        fetchProducts({ limit: 50 })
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

    if (loading) return <p className="muted">Chargement du catalogue...</p>;
    if (error) {
        return (
            <p className="alert error" role="alert">
                Erreur : {error}
            </p>
        );
    }

    return (
        <section>
            <h1>Catalogue</h1>
            <p className="muted">{products.length} produits</p>
            {cartError && (
                <p className="alert error" role="alert" onClick={clearError}>
                    {cartError}
                </p>
            )}
            <div className="grid">
                {products.map((product) => (
                    <article className="card" key={product._id}>
                        <span className="badge">{product.category}</span>
                        <h3>{product.name}</h3>
                        <p className="price">{formatPrice(product.price)}</p>
                        <button
                            className="btn"
                            disabled={product.stock === 0}
                            onClick={() => void addItem(product._id)}
                        >
                            {product.stock === 0 ? 'Rupture de stock' : 'Ajouter au panier'}
                        </button>
                    </article>
                ))}
            </div>
        </section>
    );
}