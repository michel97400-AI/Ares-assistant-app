import '../styles/Header_css.css';
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Header() {
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation(); // 👈 manquait !
    const [isLogin, setIsLogin] = useState(false);

    const checkAuth = async () => {
        try {
            const response = await fetch('/api/auth/me', { // 👈 chemin relatif
                credentials: 'include'
            });
            setIsLogin(response.ok);
        } catch {
            setIsLogin(false);
        }
    };

    useEffect(() => {
        checkAuth();
        window.addEventListener('auth-changed', checkAuth);
        return () => window.removeEventListener('auth-changed', checkAuth);
    }, [location.pathname]);

    const handleDeconnexion = async () => {
        await fetch('/api/auth/logout', { // 👈 chemin relatif
            method: 'POST',
            credentials: 'include'
        });
        setIsLogin(false);
        navigate('/');
    };

    return (
        <header>
            <div className="header-container">
                <a href="/" className="logo">Ares Assistant</a>
                
                <button 
                    className="hamburger"
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    ☰
                </button>

                <nav>
                    <ul className={menuOpen ? 'active' : ''}>
                        <li><a href="/">Accueil</a></li>
                        <li><a href="/chat">Chat</a></li>
                        <li><a href="/osint">OSINT</a></li>
                    </ul>
                </nav>

                <div className="header-actions">
                    {isLogin 
                        ? <button onClick={handleDeconnexion}>Déconnexion</button>
                        : <button onClick={() => navigate('/connection')}>Connexion</button>
                    }
                </div>
            </div>
        </header>
    )
}