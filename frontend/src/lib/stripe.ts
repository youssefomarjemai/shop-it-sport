import { loadStripe } from '@stripe/stripe-js';

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined;

// null si la clé est absente ou invalide : la page de paiement affiche alors un message clair
export const stripePromise =
    publishableKey && publishableKey.startsWith('pk_') ? loadStripe(publishableKey) : null;