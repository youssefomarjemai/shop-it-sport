
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getErrorMessage } from '../../api/client';

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const destination = location.state?.from?.pathname || '/';

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        setBusy(true);

        try {
            await login(email, password);
            navigate(destination, { replace: true });
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className="auth-page">
            <div className="card auth-card">
                <h1>Connexion</h1>
                <p className="muted">Connectez-vous pour finaliser votre commande.</p>

                <form onSubmit={handleSubmit} className="auth-form">
                    <label htmlFor="login-email">Adresse email</label>
                    <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <label htmlFor="login-password">Mot de passe</label>
                    <input
                        id="login-password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    {error && <p className="alert error" role="alert">{error}</p>}

                    <button className="btn" type="submit" disabled={busy}>
                        {busy ? 'Connexion...' : 'Se connecter'}
                    </button>
                </form>

                <p>
                    Pas encore de compte ? <Link to="/register">Créer un compte</Link>
                </p>

                <Link to="/">Retour à la boutique</Link>
            </div>
        </section>
    );
}
