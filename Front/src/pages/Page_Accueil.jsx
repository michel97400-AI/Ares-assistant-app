import { useNavigate } from 'react-router-dom';
import Header from "../composants/Header_comp";
import '../styles/Accueil.css';
import Cta from '../composants/Cta_comp';

function Accueil() {
    const navigate = useNavigate();

    const handleStartChat = () => {
        navigate('/chat');
    };
    return (
        <>
            <Header />
            <main className="accueil-main">
                {/* Hero Section */}
                <section className="hero">
                    <div className="hero-content">
                        <h1>Bienvenue sur <span className="highlight">Ares Assistant</span></h1>
                        <p className="hero-subtitle">Votre assistant IA personnalisé</p>
                        <button className="btn-primary" onClick={handleStartChat}>Essayer maintenant</button>
                    </div>

                </section>

                {/* À propos */}
                <section className="apropos">
                    <h2>À propos d'Ares Assistant</h2>
                    <p>Ares est un assistant IA conçu pour vous aider dans vos tâches quotidiennes. Fonctionnant directement depuis votre PC, il combine puissance et accessibilité pour une expérience utilisateur optimale.</p>
                </section>

                {/* Fonctionnalités */}
                <section className="features">
                    <h2>Fonctionnalités principales</h2>
                    <div className="features-grid">
                        <div className="feature-card">
                            <div className="feature-icon">⚡</div>
                            <h3>Rapide et efficace</h3>
                            <p>Réponses instantanées optimisées pour vos besoins</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">🔒</div>
                            <h3>Sécurisé</h3>
                            <p>Vos données restent privées sur votre machine</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">🎯</div>
                            <h3>Précis</h3>
                            <p>IA intelligente capable de comprendre le contexte</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">💻</div>
                            <h3>Facile d'utilisation</h3>
                            <p>Interface intuitive et conviviale</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">🚀</div>
                            <h3>Évolutif</h3>
                            <p>Améliorations et mises à jour régulières</p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">🌟</div>
                            <h3>Performant</h3>
                            <p>Optimisé pour tous les systèmes</p>
                        </div>
                    </div>
                </section>

                <Cta />
            </main>
        </>
    )
}

export default Accueil;