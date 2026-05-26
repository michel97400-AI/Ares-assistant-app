import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../composants/Header_comp';
import '../styles/Connection.css';
import Cta from '../composants/Cta_comp';


const API_BASE_URL = import.meta.env.VITE_API_URL;

export default function Connection() {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ email: '', password: '', confirmPassword: '' });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsLoading(true);

        // Validation de base
        if (!formData.email || !formData.password) {
            setError('Veuillez remplir tous les champs');
            setIsLoading(false);
            return;
        }

        if (!isLogin && formData.password !== formData.confirmPassword) {
            setError('Les mots de passe ne correspondent pas');
            setIsLoading(false);
            return;
        }

        if (formData.password.length < 6) {
            setError('Le mot de passe doit contenir au moins 6 caractères');
            setIsLoading(false);
            return;
        }

        try {
            const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
            
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    email: formData.email,
                    password: formData.password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.detail || 'Une erreur s\'est produite');
                setIsLoading(false);
                return;
            }

            setSuccess(isLogin ? 'Connexion réussie !' : 'Compte créé avec succès !');

            // Rediriger vers le chat après 1.5s
            setTimeout(async () => {
                window.dispatchEvent(new Event('auth-changed'));
                await navigate('/chat'); // navigate d'abord
            }, 1500);
        } catch (err) {
            console.error('Erreur:', err);
            setError('Impossible de se connecter au serveur');
            setIsLoading(false);
        }
    };

    return (
        <>
            <Header />
            <main className="connection-main">
                <div className="connection-container">
                    {/* Côté gauche - Branding */}
                    <div className="connection-brand">
                        <div className="brand-content">
                            <h1>Ares Assistant</h1>
                            <p>Votre assistant IA personnel</p>
                            <div className="brand-features">
                                <div className="brand-feature">
                                    <p>Rapide et intelligent</p>
                                </div>
                                <div className="brand-feature">
                                    <p>100% sécurisé</p>
                                </div>
                                <div className="brand-feature">
                                    <p>Toujours disponible</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Côté droit - Formulaire */}
                    <div className="connection-form-container">
                        <div className="form-wrapper">
                            <h2>{isLogin ? 'Connexion' : 'Inscription'}</h2>
                            <p className="form-subtitle">
                                {isLogin ? 'Accédez à votre compte' : 'Créez votre compte'}
                            </p>

                            {error && <div className="alert alert-error">❌ {error}</div>}
                            {success && <div className="alert alert-success">✅ {success}</div>}

                            <form onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label htmlFor="email">Email</label>
                                    <input
                                        type="email"
                                        id="email"
                                        name="email"
                                        placeholder="votre@email.com"
                                        value={formData.email}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="password">Mot de passe</label>
                                    <input
                                        type="password"
                                        id="password"
                                        name="password"
                                        placeholder="••••••••"
                                        value={formData.password}
                                        onChange={handleChange}
                                    />
                                </div>

                                {!isLogin && (
                                    <div className="form-group">
                                        <label htmlFor="confirmPassword">Confirmer le mot de passe</label>
                                        <input
                                            type="password"
                                            id="confirmPassword"
                                            name="confirmPassword"
                                            placeholder="••••••••"
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                        />
                                    </div>
                                )}

                                <button type="submit" className="btn-submit" disabled={isLoading}>
                                    {isLoading ? '⏳ Veuillez patienter...' : (isLogin ? 'Se connecter' : "S'inscrire")}
                                </button>
                            </form>

                            <div className="form-footer">
                                <p>
                                    {isLogin ? "Pas encore de compte ? " : "Vous avez déjà un compte ? "}
                                    <button
                                        type="button"
                                        className="toggle-btn"
                                        onClick={() => {
                                            setIsLogin(!isLogin);
                                            setFormData({ email: '', password: '', confirmPassword: '' });
                                            setError('');
                                        }}
                                    >
                                        {isLogin ? 'Inscrivez-vous' : 'Connectez-vous'}
                                    </button>
                                </p>
                            </div>

                            <div className="form-divider">ou</div>

                            <button className="btn-demo" onClick={() => navigate('/chat')}>
                                Essayer en démo
                            </button>
                        </div>
                    </div>
                </div>
                
            </main>
            <Cta />
        </>
    );
}