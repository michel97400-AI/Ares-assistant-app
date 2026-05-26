import { useState } from 'react';
import Header from "../composants/Header_comp";
import '../styles/OSINT.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function OSINT() {
    const [searchType, setSearchType] = useState('pseudo');
    const [searchQuery, setSearchQuery] = useState('');
    const [results, setResults] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSearch = async (e) => {
        e.preventDefault();
        
        if (!searchQuery.trim()) {
            setError('Veuillez entrer une valeur à rechercher');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        try {
            const response = await fetch(`${API_BASE_URL}/api/osint/search`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: searchType,  // 👈 "type" pas "search_type"
                    query: searchQuery
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Erreur de recherche');
            }

            const data = await response.json();
            setResults(data);
        } catch (err) {
            setError(err.message || 'Erreur lors de la recherche');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <Header />
            <main className="osint-container">
                <div className="osint-header">
                    <h1>🔍 Agent OSINT</h1>
                    <p>Recherchez des informations publiques en ligne</p>
                </div>

                <div className="osint-content">
                    {/* Panneau de recherche */}
                    <div className="search-panel">
                        <form onSubmit={handleSearch} className="search-form">
                            <div className="search-type-selector">
                                <label>
                                    <input 
                                        type="radio" 
                                        value="pseudo" 
                                        checked={searchType === 'pseudo'}
                                        onChange={(e) => setSearchType(e.target.value)}
                                    />
                                    <span>🔤 Pseudo</span>
                                </label>
                                <label>
                                    <input 
                                        type="radio" 
                                        value="email" 
                                        checked={searchType === 'email'}
                                        onChange={(e) => setSearchType(e.target.value)}
                                    />
                                    <span>📧 Email</span>
                                </label>
                                <label>
                                    <input 
                                        type="radio" 
                                        value="person" 
                                        checked={searchType === 'person'}
                                        onChange={(e) => setSearchType(e.target.value)}
                                    />
                                    <span>👤 Personne</span>
                                </label>
                            </div>

                            <div className="search-input-group">
                                <input 
                                    type="text"
                                    placeholder={
                                        searchType === 'pseudo' ? 'Entrez un pseudo...' :
                                        searchType === 'email' ? 'Entrez un email...' :
                                        'Entrez un nom complet...'
                                    }
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    disabled={isLoading}
                                    className="search-input"
                                />
                                <button 
                                    type="submit"
                                    disabled={isLoading}
                                    className="search-btn"
                                >
                                    {isLoading ? '⏳ Recherche...' : '🔎 Rechercher'}
                                </button>
                            </div>
                        </form>

                        {error && <div className="error-message">⚠️ {error}</div>}
                    </div>

                    {/* Résultats */}
                    <div className="results-panel">
                        {isLoading && (
                            <div className="loading-state">
                                <div className="spinner"></div>
                                <p>Recherche en cours...</p>
                            </div>
                        )}

                        {results && !isLoading && (
                            <div className="results-container">

                                {/* Résultats PSEUDO */}
                                {searchType === 'pseudo' && (
                                    <div className="username-results">
                                        <h2>Résultats pour : <strong>{searchQuery}</strong></h2>
                                        <div className="platforms-grid">
                                            {results.results && results.results.map((item, idx) => (
                                                <div key={idx} className={`platform-card ${item.found ? 'found' : 'not-found'}`}>
                                                    <div className="platform-name">{item.platform}</div>
                                                    
                                                    {item.found === true && (
                                                        <>
                                                            <div className="platform-status">✅ Trouvé</div>
                                                            {item.info && (
                                                                <div className="platform-info">
                                                                    {item.info.name !== 'N/A' && <p>👤 {item.info.name}</p>}
                                                                    {item.info.bio !== 'N/A' && <p>📝 {item.info.bio}</p>}
                                                                    <p>⭐ {item.info.followers} followers</p>
                                                                    <p>📁 {item.info.public_repos} repos</p>
                                                                </div>
                                                            )}
                                                            <a href={item.url} target="_blank" rel="noopener noreferrer" className="platform-link">
                                                                Voir le profil →
                                                            </a>
                                                        </>
                                                    )}

                                                    {item.found === false && (
                                                        <div className="platform-status">❌ Non trouvé</div>
                                                    )}

                                                    {item.status && (
                                                        <>
                                                            <div className="platform-status">🔗 {item.status}</div>
                                                            <a href={item.url} target="_blank" rel="noopener noreferrer" className="platform-link">
                                                                Vérifier →
                                                            </a>
                                                        </>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Résultats EMAIL */}
                                {searchType === 'email' && (
                                    <div className="email-results">
                                        <h2>Ressources pour : <strong>{searchQuery}</strong></h2>
                                        <div className="platforms-grid">
                                            {results.results && results.results.map((item, idx) => (
                                                <div key={idx} className="platform-card">
                                                    <div className="platform-name">{item.name}</div>
                                                    {item.tip && <p className="platform-tip">💡 {item.tip}</p>}
                                                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="platform-link">
                                                        Ouvrir →
                                                    </a>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Résultats PERSON */}
                                {searchType === 'person' && (
                                    <div className="person-results">
                                        <h2>Ressources pour : <strong>{searchQuery}</strong></h2>
                                        
                                        <div className="platforms-grid">
                                            {results.results?.sources && results.results.sources.map((source, idx) => (
                                                <div key={idx} className="platform-card">
                                                    <div className="platform-name">{source.name}</div>
                                                    <p>{source.description}</p>
                                                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="platform-link">
                                                        Rechercher →
                                                    </a>
                                                </div>
                                            ))}
                                        </div>

                                        {results.results?.tips && (
                                            <div className="tips-section">
                                                <h3>💡 Conseils</h3>
                                                <ul>
                                                    {results.results.tips.map((tip, idx) => (
                                                        <li key={idx}>{tip}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {!isLoading && !results && (
                            <div className="empty-state">
                                <div className="empty-icon">🔍</div>
                                <p>Effectuez une recherche pour commencer</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </>
    )
}