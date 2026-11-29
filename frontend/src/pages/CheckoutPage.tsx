import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Elements } from '@stripe/react-stripe-js';
import type { StripeElementsOptions } from '@stripe/stripe-js';
import { createPaymentIntent } from '../api/payments';
import { getErrorMessage } from '../api/client';
import CheckoutForm from '../components/CheckoutForm';
import { useCart } from '../context/useCart';
import { formatPrice } from '../lib/format';
import { stripePromise } from '../lib/stripe';
import type { PaymentIntentResponse } from '../types';

type PaymentState = { payment: PaymentIntentResponse } | { error: string };

const appearance: StripeElementsOptions['appearance'] = {
    theme: 'night',
    variables: { colorPrimary: '#22d3ee', borderRadius: '12px' },
};

export default function CheckoutPage() {
    const { cart, loading, totalItems, totalPrice } = useCart();
    const itemCount = cart?.items.length ?? 0;
    const [state, setState] = useState<PaymentState | null>(null);

    // Une seule demande de paiement, même si React exécute l'effet deux fois en développement
    const requestRef = useRef<Promise<PaymentIntentResponse> | null>(null);

    useEffect(() => {
        if (loading || itemCount === 0) return;
        let cancelled = false;

        requestRef.current ??= createPaymentIntent();
        requestRef.current
            .then((payment) => {
                if (!cancelled) setState({ payment });
            })
            .catch((err) => {
                requestRef.current = null; // permet de réessayer
                if (!cancelled) setState({ error: getErrorMessage(err) });
            });

        return () => {
            cancelled = true;
        };
    }, [loading, itemCount]);

    if (loading) return <p className="muted">Chargement...</p>;

    if (itemCount === 0) {
        return (
            <section>
                <h1>Paiement</h1>
                <p className="alert">Votre panier est vide : rien à payer pour le moment.</p>
                <Link to="/" className="btn">
                    Retour au catalogue
                </Link>
            </section>
        );
    }

    if (!stripePromise) {
        return (
            <section>
                <h1>Paiement</h1>
                <p className="alert error" role="alert">
                    La clé publique Stripe est absente ou invalide : vérifiez VITE_STRIPE_PUBLISHABLE_KEY dans
                    frontend/.env, puis relancez le frontend.
                </p>
            </section>
        );
    }

    return (
        <section>
            <h1>Paiement</h1>

            <div className="cart-layout">
                <div className="card">
                    {!state && <p className="muted">Préparation du paiement sécurisé...</p>}

                    {state && 'error' in state && (
                        <>
                            <p className="alert error" role="alert">
                                {state.error}
                            </p>
                            <Link to="/cart" className="btn secondary">
                                Modifier mon panier
                            </Link>
                        </>
                    )}

                    {state && 'payment' in state && (
                        <Elements
                            stripe={stripePromise}
                            options={{ clientSecret: state.payment.clientSecret, appearance, locale: 'fr' }}
                        >
                            <CheckoutForm orderId={state.payment.orderId} amount={state.payment.amount} />
                        </Elements>
                    )}
                </div>

                <aside className="card cart-summary" aria-label="Récapitulatif de la commande">
                    <h2>Votre commande</h2>
                    <ul className="summary-list">
                        {cart?.items.map(({ product, quantity, subtotal }) => (
                            <li className="summary-line" key={product._id}>
                                <span>
                                    {product.name} <span className="muted">× {quantity}</span>
                                </span>
                                <span>{formatPrice(subtotal)}</span>
                            </li>
                        ))}
                    </ul>
                    <p className="cart-total">
                        <span>
                            Total ({totalItems} article{totalItems > 1 ? 's' : ''})
                        </span>
                        <span className="price">{formatPrice(totalPrice)}</span>
                    </p>
                    <Link to="/cart" className="btn secondary">
                        Modifier le panier
                    </Link>
                </aside>
            </div>
        </section>
    );
}