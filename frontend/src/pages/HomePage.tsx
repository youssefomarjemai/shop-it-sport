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

    if (loading) return <p>Chargement du catalogue...</p>;
    if (error) return <p role="alert">Erreur : {error}</p>;

    return (
        <section>
            <h1>Catalogue</h1>
            <p>{products.length} produits</p>
            <ul>
                {products.map((product) => (
                    <li key={product._id}>
                        {product.name} : {formatPrice(product.price)}
                    </li>
                ))}
            </ul>
        </section>
    );
}