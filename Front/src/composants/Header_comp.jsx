import '../styles/Header_css.css';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Header() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const [isLogin, setIsLogin] = useState(false);
    const [userEmail, setUserEmail] = useState('');
    const profileRef = useRef(null);
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    
    const checkAuth = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
                credentials: 'include'
            });
            if (response.ok) {
                const data = await response.json();
                setIsLogin(true);
                setUserEmail(data.email || '');
            } else {
                setIsLogin(false);
                setUserEmail('');
            }
        } catch {
            setIsLogin(false);
            setUserEmail('');
        }
    };

    useEffect(() => {
        checkAuth();
        window.addEventListener('auth-changed', checkAuth);
        return () => window.removeEventListener('auth-changed', checkAuth);
    }, [location.pathname]);

    // Fermer le menu profil si on clique ailleurs
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (profileRef.current && !profileRef.current.contains(e.target)) {
                setProfileMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleDeconnexion = async () => {
        await fetch(`${API_BASE_URL}/api/auth/logout`, {
            method: 'POST',
            credentials: 'include'
        });
        setIsLogin(false);
        setUserEmail('');
        setProfileMenuOpen(false);
        window.dispatchEvent(new Event('auth-changed'));
        navigate('/');
    };

    // Initiale de l'utilisateur pour l'avatar
    const userInitial = userEmail ? userEmail[0].toUpperCase() : '?';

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
                    {isLogin ? (
                        // Icône profil avec menu déroulant
                        <div className="profile-wrapper" ref={profileRef}>
                            <button
                                className="profile-btn"
                                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                            >
                                <div className="profile-avatar">{userInitial}</div>
                                <span className="profile-status-dot"></span>
                            </button>

                            {profileMenuOpen && (
                                <div className="profile-dropdown">
                                    <div className="profile-dropdown-header">
                                        <div className="profile-avatar-large">{userInitial}</div>
                                        <span className="profile-email">{userEmail}</span>
                                    </div>
                                    <hr className="profile-divider" />
                                    <button
                                        className="profile-dropdown-item logout"
                                        onClick={handleDeconnexion}
                                    >
                                        🚪 Déconnexion
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <button 
                            className="btn-connexion"
                            onClick={() => navigate('/connection')}
                        >
                            Connexion
                        </button>
                    )}
                </div>
            </div>
        </header>
    )
}