import { useState } from 'react';
import Header from "../composants/Header_comp";
import '../styles/OSINT.css';

const API_BASE_URL = import.meta.env.VITE_API_URL;

export default function OSINT() {
    const [searchType, setSearchType] = useState('username'); // username, email, person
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
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    search_type: searchType,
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
            console.error('Erreur:', err);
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
                                        value="username" 
                                        checked={searchType === 'username'}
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
                                        searchType === 'username' ? 'Entrez un pseudo...' :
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

                        {error && (
                            <div className="error-message">
                                ⚠️ {error}
                            </div>
                        )}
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
                                {searchType === 'username' && (
                                    <div className="username-results">
                                        <h2>Résultats pour le pseudo : <strong>{searchQuery}</strong></h2>
                                        
                                        <div className="platforms-grid">
                                            {results.platforms && Object.entries(results.platforms).map(([platform, found]) => (
                                                <div key={platform} className={`platform-card ${found ? 'found' : 'not-found'}`}>
                                                    <div className="platform-name">{platform}</div>
                                                    <div className="platform-status">
                                                        {found ? '✅ Trouvé' : '❌ Non trouvé'}
                                                    </div>
                                                    {found && found.url && (
                                                        <a href={found.url} target="_blank" rel="noopener noreferrer" className="platform-link">
                                                            Voir le profil →
                                                        </a>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="summary">
                                            <p><strong>Résumé :</strong> {results.found_count} compte(s) trouvé(s)</p>
                                        </div>
                                    </div>
                                )}

                                {searchType === 'email' && (
                                    <div className="email-results">
                                        <h2>Informations pour : <strong>{searchQuery}</strong></h2>
                                        
                                        {results.found ? (
                                            <div className="email-info">
                                                <div className="info-item">
                                                    <span className="label">Email :</span>
                                                    <span className="value">{results.email}</span>
                                                </div>
                                                {results.associated_accounts && results.associated_accounts.length > 0 && (
                                                    <>
                                                        <div className="label">Comptes associés :</div>
                                                        <div className="accounts-list">
                                                            {results.associated_accounts.map((account, idx) => (
                                                                <div key={idx} className="account-item">
                                                                    <span className="platform">{account.platform}</span>
                                                                    <span className="username">{account.username}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="no-results">
                                                ❌ Aucune information trouvée pour cet email
                                            </div>
                                        )}
                                    </div>
                                )}

                                {searchType === 'person' && (
                                    <div className="person-results">
                                        <h2>Résultats pour : <strong>{searchQuery}</strong></h2>
                                        
                                        {results.results && results.results.length > 0 ? (
                                            <div className="person-list">
                                                {results.results.map((person, idx) => (
                                                    <div key={idx} className="person-card">
                                                        <div className="person-info">
                                                            <h3>{person.name}</h3>
                                                            {person.description && <p>{person.description}</p>}
                                                            {person.sources && (
                                                                <div className="sources">
                                                                    <span className="label">Sources :</span>
                                                                    {person.sources.map((source, i) => (
                                                                        <a key={i} href={source.url} target="_blank" rel="noopener noreferrer" className="source-link">
                                                                            {source.name}
                                                                        </a>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="no-results">
                                                ❌ Aucun résultat trouvé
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
