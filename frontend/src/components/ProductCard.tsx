import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/useCart';
import { formatPrice } from '../lib/format';
import type { Product } from '../types';

type AddStatus = 'idle' | 'adding' | 'added';

function stockLabel(stock: number) {
    if (stock === 0) return { text: 'Rupture de stock', className: 'out' };
    if (stock <= 5) return { text: `Plus que ${stock} en stock`, className: 'low' };
    return { text: 'En stock', className: 'ok' };
}

export default function ProductCard({ product }: { product: Product }) {
    const { addItem } = useCart();
    const [status, setStatus] = useState<AddStatus>('idle');
    const stock = stockLabel(product.stock);

    const handleAdd = async () => {
        setStatus('adding');
        const ok = await addItem(product._id);
        setStatus(ok ? 'added' : 'idle');
        if (ok) setTimeout(() => setStatus('idle'), 1500);
    };

    const buttonText =
        product.stock === 0
            ? 'Rupture de stock'
            : status === 'adding'
                ? 'Ajout...'
                : status === 'added'
                    ? 'Ajouté ✓'
                    : 'Ajouter au panier';

    return (
        <article className="card product-card">
            <Link to={`/products/${product._id}`} className="card-media" aria-hidden="true" tabIndex={-1}>
                {product.image ? (
                    <img src={product.image} alt="" loading="lazy" />
                ) : (
                    <span>{product.name.charAt(0)}</span>
                )}
            </Link>
            <div className="card-body">
                <div className="card-meta">
                    <span className="badge category">{product.category}</span>
                    <span className={`badge ${stock.className}`}>{stock.text}</span>
                </div>
                <h3>
                    <Link to={`/products/${product._id}`} className="card-title">
                        {product.name}
                    </Link>
                </h3>
                <p className="muted card-description">{product.description}</p>
            </div>
            <div className="card-footer">
                <span className="price">{formatPrice(product.price)}</span>
                <button
                    className="btn"
                    disabled={product.stock === 0 || status === 'adding'}
                    onClick={() => void handleAdd()}
                >
                    {buttonText}
                </button>
            </div>
        </article>
    );
}