import { useEffect, useState } from 'react';
import { fetchProducts } from '../api/products';
import { getErrorMessage } from '../api/client';
import { formatPrice } from '../lib/format';
import type { Product } from '../types';

export default function HomePage() {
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
            <div className="grid">
                {products.map((product) => (
                    <article className="card" key={product._id}>
                        <span className="badge">{product.category}</span>
                        <h3>{product.name}</h3>
                        <p className="price">{formatPrice(product.price)}</p>
                    </article>
                ))}
            </div>
        </section>
    );
}