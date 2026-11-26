import { useParams } from 'react-router-dom';

export default function ConfirmationPage() {
    const { orderId } = useParams();
    return <h1>Confirmation de la commande {orderId}</h1>;
}