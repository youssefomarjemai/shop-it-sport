
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/useCart';
import { formatPrice } from '../lib/format';
import type { Product } from '../types';
import ProductThumb3D from '../components/ProductThumb3D';
import { productModel } from '../lib/productModels';

type AddStatus = 'idle' | 'adding' | 'added' | 'error';

function stockLabel(stock: number) {
    if (stock === 0) {
        return {
            text: 'Indisponible',
            className: 'out',
        };
    }

    if (stock <= 5) {
        return {
            text: `Plus que ${stock} en stock`,
            className: 'low',
        };
    }

    return {
        text: 'En stock',
        className: 'ok',
    };
}

export default function ProductCard({
    product,
}: {
    product: Product;
}) {
    const { addItem } = useCart();

    const [status, setStatus] = useState<AddStatus>('idle');

    const stock = stockLabel(product.stock);
    const model = productModel(product.name);

    const handleAdd = async () => {
        if (status === 'adding' || product.stock === 0) {
            return;
        }

        setStatus('adding');

        try {
            const success = await addItem(product._id);

            setStatus(success ? 'added' : 'error');

            window.setTimeout(() => {
                setStatus('idle');
            }, 1800);
        } catch {
            setStatus('error');

            window.setTimeout(() => {
                setStatus('idle');
            }, 1800);
        }
    };

    const buttonText = {
        idle: 'Ajouter au panier',
        adding: 'Ajout en cours…',
        added: 'Ajouté au panier ✓',
        error: 'Réessayer',
    }[status];

    return (
        <article className="card product-card">
            <Link
                to={`/products/${product._id}`}
                className="card-media"
                aria-label={`Découvrir ${product.name}`}
            >
                {model ? (
                    <ProductThumb3D
                        src={model}
                        alt={product.name}
                    />
                ) : (
                    <span>
                        {product.name.charAt(0)}
                    </span>
                )}
            </Link>

            <div className="card-body">
                <div className="card-meta">
                    <span className="badge category">
                        {product.category}
                    </span>

                    <span className={`badge ${stock.className}`}>
                        {stock.text}
                    </span>
                </div>

                <h3>
                    <Link
                        to={`/products/${product._id}`}
                        className="card-title"
                    >
                        {product.name}
                    </Link>
                </h3>

                <p className="muted card-description">
                    {product.description}
                </p>
            </div>

            <div className="card-footer">
                <span className="price">
                    {formatPrice(product.price)}
                </span>

                <button
                    className="btn"
                    disabled={
                        product.stock === 0 ||
                        status === 'adding' ||
                        status === 'added'
                    }
                    onClick={() => void handleAdd()}
                    aria-live="polite"
                >
                    {product.stock === 0
                        ? 'Indisponible'
                        : buttonText}
                </button>
            </div>
        </article>
    );
}
