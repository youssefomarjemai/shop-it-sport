
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMyOrders } from '../api/payments';
import { getErrorMessage } from '../api/client';
import { formatPrice } from '../lib/format';
import type { Order } from '../types';

const STATUS_LABELS: Record<Order['status'], string> = {
    paid: 'Payée',
    pending: 'En attente',
    failed: 'Échouée',
    cancelled: 'Annulée',
};

const STATUS_CLASSES: Record<Order['status'], string> = {
    paid: 'success',
    pending: 'pending',
    failed: 'error',
    cancelled: 'muted',
};

export default function OrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        fetchMyOrders()
            .then((data) => {
                if (!cancelled) setOrders(data);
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

    if (loading) {
        return (
            <section>
                <h1>Mes commandes</h1>
                <p className="muted">Chargement de votre historique...</p>
            </section>
        );
    }

    return (
        <section className="orders-page">
            <h1>Mes commandes</h1>
            <p className="muted">
                Retrouvez ici l'historique de vos achats.
            </p>

            {error && (
                <p className="alert error" role="alert">
                    {error}
                </p>
            )}

            {!error && orders.length === 0 && (
                <div className="card">
                    <h2>Aucune commande pour le moment</h2>
                    <p className="muted">
                        Vos commandes apparaîtront ici après vos achats.
                    </p>
                    <Link to="/" className="btn">
                        Découvrir nos produits
                    </Link>
                </div>
            )}

            <div className="orders-list">
                {orders.map((order) => (
                    <article className="card order-card" key={order._id}>
                        <div className="order-header">
                            <div>
                                <h2>
                                    Commande #{order._id.slice(-8).toUpperCase()}
                                </h2>
                                <p className="muted">
                                    {new Date(order.createdAt).toLocaleString('fr-FR')}
                                </p>
                            </div>

                            <span className={`order-status ${STATUS_CLASSES[order.status]}`}>
                                {STATUS_LABELS[order.status]}
                            </span>
                        </div>

                        <ul className="summary-list">
                            {order.items.map((item, index) => (
                                <li className="summary-line" key={`${item.product}-${index}`}>
                                    <span>
                                        {item.name} × {item.quantity}
                                    </span>
                                    <span>
                                        {formatPrice(item.price * item.quantity)}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="order-total">
                            <span>Total</span>
                            <strong>
                                {formatPrice(order.totalAmount)}
                            </strong>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
