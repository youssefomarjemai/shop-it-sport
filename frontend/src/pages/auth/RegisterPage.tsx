
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getErrorMessage } from '../../api/client';

export default function RegisterPage() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const destination = location.state?.from?.pathname || '/checkout';

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Les mots de passe ne correspondent pas');
            return;
        }

        setBusy(true);

        try {
            await register(name, email, password);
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
                <h1>Créer un compte</h1>
                <p className="muted">Rejoignez Shop-It Sport.</p>

                <form onSubmit={handleSubmit} className="auth-form">
                    <label htmlFor="register-name">Nom complet</label>
                    <input
                        id="register-name"
                        type="text"
                        autoComplete="name"
                        minLength={2}
                        maxLength={80}
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />

                    <label htmlFor="register-email">Adresse email</label>
                    <input
                        id="register-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <label htmlFor="register-password">Mot de passe</label>
                    <input
                        id="register-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={72}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    <label htmlFor="register-confirm">Confirmer le mot de passe</label>
                    <input
                        id="register-confirm"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={72}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                    />

                    {error && <p className="alert error" role="alert">{error}</p>}

                    <button className="btn" type="submit" disabled={busy}>
                        {busy ? 'Création...' : 'Créer mon compte'}
                    </button>
                </form>

                <p>
                    Déjà inscrit ? <Link to="/login">Se connecter</Link>
                </p>

                <Link to="/">Retour à la boutique</Link>
            </div>
        </section>
    );
}
