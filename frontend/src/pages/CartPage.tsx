import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/useCart';
import { formatPrice } from '../lib/format';

export default function CartPage() {
    const { cart, loading, error, totalItems, totalPrice, updateItem, removeItem, clear, clearError } =
        useCart();
    const [busy, setBusy] = useState(false);

    // Évite les doubles clics pendant qu'une action est en cours
    const act = async (action: () => Promise<boolean>) => {
        setBusy(true);
        await action();
        setBusy(false);
    };

    if (loading) return <p className="muted">Chargement du panier...</p>;

    const items = cart?.items ?? [];

    if (items.length === 0) {
        return (
            <section>
                <h1>Panier</h1>
                {error && (
                    <p className="alert error" role="alert">
                        {error}
                    </p>
                )}
                <p className="alert">Votre panier est vide.</p>
                <Link to="/" className="btn">
                    Découvrir le catalogue
                </Link>
            </section>
        );
    }

    return (
        <section>
            <h1>Panier</h1>
            <p className="muted">
                {totalItems} article{totalItems > 1 ? 's' : ''}
            </p>

            {error && (
                <p className="alert error" role="alert">
                    {error}{' '}
                    <button className="link-button" onClick={clearError}>
                        Fermer
                    </button>
                </p>
            )}

            <div className="cart-layout">
                <ul className="cart-list">
                    {items.map(({ product, quantity, subtotal }) => (
                        <li className="card cart-item" key={product._id}>
                            <div className="cart-item-info">
                                <Link to={`/products/${product._id}`} className="card-title">
                                    <strong>{product.name}</strong>
                                </Link>
                                <span className="muted">{formatPrice(product.price)} l’unité</span>
                                {quantity >= product.stock && <span className="badge low">Stock maximal atteint</span>}
                            </div>

                            <div className="qty" role="group" aria-label={`Quantité de ${product.name}`}>
                                <button
                                    className="btn secondary"
                                    aria-label="Diminuer la quantité"
                                    disabled={busy || quantity <= 1}
                                    onClick={() => void act(() => updateItem(product._id, quantity - 1))}
                                >
                                    −
                                </button>
                                <span aria-live="polite">{quantity}</span>
                                <button
                                    className="btn secondary"
                                    aria-label="Augmenter la quantité"
                                    disabled={busy || quantity >= product.stock}
                                    onClick={() => void act(() => updateItem(product._id, quantity + 1))}
                                >
                                    +
                                </button>
                            </div>

                            <span className="price cart-subtotal">{formatPrice(subtotal)}</span>

                            <button
                                className="btn secondary"
                                disabled={busy}
                                aria-label={`Retirer ${product.name} du panier`}
                                onClick={() => void act(() => removeItem(product._id))}
                            >
                                Retirer
                            </button>
                        </li>
                    ))}
                </ul>

                <aside className="card cart-summary" aria-label="Récapitulatif">
                    <h2>Récapitulatif</h2>
                    <p className="cart-total">
                        <span>Total</span>
                        <span className="price">{formatPrice(totalPrice)}</span>
                    </p>
                    <Link to="/checkout" className="btn">
                        Passer au paiement
                    </Link>
                    <button className="btn secondary" disabled={busy} onClick={() => void act(clear)}>
                        Vider le panier
                    </button>
                </aside>
            </div>
        </section>
    );
}