import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { formatPrice } from '../lib/format';

interface Props {
    orderId: string;
    amount: number;
}

export default function CheckoutForm({ orderId, amount }: Props) {
    const stripe = useStripe();
    const elements = useElements();
    const navigate = useNavigate();
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState('');

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!stripe || !elements) return;

        setSubmitting(true);
        setMessage('');

        const { error } = await stripe.confirmPayment({
            elements,
            confirmParams: {
                // Utilisé seulement si la banque exige une authentification (3D Secure)
                return_url: `${window.location.origin}/confirmation/${orderId}`,
            },
            redirect: 'if_required',
        });

        if (error) {
            setMessage(error.message ?? 'Le paiement a échoué, veuillez réessayer.');
            setSubmitting(false);
            return;
        }

        // Paiement accepté sans redirection : le webhook met la commande à jour côté serveur
        navigate(`/confirmation/${orderId}`);
    };

    return (
        <form className="pay-form" onSubmit={(event) => void handleSubmit(event)}>
            <PaymentElement />

            {message && (
                <p className="alert error" role="alert">
                    {message}
                </p>
            )}

            <button className="btn" type="submit" disabled={!stripe || !elements || submitting}>
                {submitting ? 'Paiement en cours...' : `Payer ${formatPrice(amount)}`}
            </button>

            <p className="muted pay-note">
                Mode test : utilisez la carte 4242 4242 4242 4242, une date future et un code à 3 chiffres.
            </p>
        </form>
    );
}