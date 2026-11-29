import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { fetchOrder } from '../api/payments';
import { getErrorMessage } from '../api/client';
import { useCart } from '../context/useCart';
import { formatPrice } from '../lib/format';
import type { Order } from '../types';

const POLL_INTERVAL_MS = 1500;
const MAX_ATTEMPTS = 20; // environ 30 secondes

type State = { order: Order } | { notFound: true } | { error: string };

function OrderConfirmation({ orderId }: { orderId: string }) {
    const { refresh } = useCart();
    const [state, setState] = useState<State | null>(null);
    const [timedOut, setTimedOut] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const refreshed = useRef(false);

    // Interroge le serveur tant que la commande est en attente (le webhook peut arriver en retard)
    useEffect(() => {
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let tries = 0;

        const poll = async () => {
            try {
                const order = await fetchOrder(orderId);
                if (cancelled) return;
                setState({ order });
                if (order.status === 'pending') {
                    tries += 1;
                    if (tries >= MAX_ATTEMPTS) {
                        setTimedOut(true);
                        return;
                    }
                    timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
                }
            } catch (err) {
                if (cancelled) return;
                const status = axios.isAxiosError(err) ? err.response?.status : undefined;
                setState(
                    status === 404 || status === 400
                        ? { notFound: true }
                        : { error: getErrorMessage(err) }
                );
            }
        };

        void poll();
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [orderId, attempt]);

    // Commande payée : le serveur a vidé le panier, on met l'interface à jour
    const status = state && 'order' in state ? state.order.status : null;
    useEffect(() => {
        if (status === 'paid' && !refreshed.current) {
            refreshed.current = true;
            void refresh();
        }
    }, [status, refresh]);

    const retry = () => {
        setTimedOut(false);
        setAttempt((value) => value + 1);
    };

    if (!state) {
        return (
            <section aria-live="polite">
                <h1>Confirmation</h1>
                <p className="muted">
                    <span className="spinner" aria-hidden="true" /> Vérification de votre paiement...
                </p>
            </section>
        );
    }

    if ('notFound' in state) {
        return (
            <section>
                <h1>Commande introuvable</h1>
                <p className="muted">
                    Cette commande n’existe pas, ou elle a été passée depuis un autre navigateur.
                </p>
                <Link to="/" className="btn secondary">
                    Retour au catalogue
                </Link>
            </section>
        );
    }

    if ('error' in state) {
        return (
            <section>
                <h1>Confirmation</h1>
                <p className="alert error" role="alert">
                    Erreur : {state.error}
                </p>
                <button className="btn secondary" onClick={retry}>
                    Réessayer
                </button>
            </section>
        );
    }

    const { order } = state;
    const reference = order._id.slice(-8).toUpperCase();

    if (order.status === 'pending') {
        return (
            <section aria-live="polite">
                <h1>Confirmation</h1>
                {timedOut ? (
                    <>
                        <p className="alert">
                            La confirmation de votre paiement tarde. Votre commande {reference} reste en attente :
                            aucun montant n’est débité tant qu’elle n’est pas confirmée.
                        </p>
                        <div className="actions">
                            <button className="btn" onClick={retry}>
                                Vérifier à nouveau
                            </button>
                            <Link to="/" className="btn secondary">
                                Retour au catalogue
                            </Link>
                        </div>
                    </>
                ) : (
                    <p className="muted">
                        <span className="spinner" aria-hidden="true" /> Confirmation de votre paiement en cours...
                    </p>
                )}
            </section>
        );
    }

    if (order.status === 'failed' || order.status === 'cancelled') {
        return (
            <section>
                <h1>Paiement non abouti</h1>
                <p className="alert error" role="alert">
                    {order.status === 'failed'
                        ? 'Votre paiement a été refusé. Aucun montant n’a été débité et votre panier est conservé.'
                        : 'Cette commande a été annulée.'}
                </p>
                <div className="actions">
                    <Link to="/cart" className="btn">
                        Retourner au panier
                    </Link>
                    <Link to="/" className="btn secondary">
                        Retour au catalogue
                    </Link>
                </div>
            </section>
        );
    }

    return (
        <section>
            <h1>Merci pour votre commande !</h1>
            <p className="alert success" role="status">
                Paiement confirmé. Référence de la commande : <strong>{reference}</strong>
            </p>

            <div className="card confirm-card">
                <h2>Récapitulatif</h2>
                <p className="muted">
                    Commande passée le {new Date(order.createdAt).toLocaleString('fr-FR')}
                </p>
                <ul className="summary-list">
                    {order.items.map((item) => (
                        <li className="summary-line" key={item.product}>
                            <span>
                                {item.name} <span className="muted">× {item.quantity}</span>
                            </span>
                            <span>{formatPrice(item.price * item.quantity)}</span>
                        </li>
                    ))}
                </ul>
                <p className="cart-total">
                    <span>Total payé</span>
                    <span className="price">{formatPrice(order.totalAmount)}</span>
                </p>
            </div>

            <div className="actions">
                <Link to="/" className="btn">
                    Continuer mes achats
                </Link>
            </div>
        </section>
    );
}

export default function ConfirmationPage() {
    const { orderId = '' } = useParams();
    // key={orderId} : l'état est réinitialisé si l'on change de commande
    return <OrderConfirmation key={orderId} orderId={orderId} />;
}