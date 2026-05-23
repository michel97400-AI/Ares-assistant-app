import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from "../composants/Header_comp";
import ReactMarkdown from 'react-markdown';
import '../styles/Chat.css';



const API_BASE_URL = import.meta.env.VITE_API_URL;

export default function Chat() {
    const navigate = useNavigate();
    // État des conversations
    const [conversations, setConversations] = useState([]);
    const [currentConversation, setCurrentConversation] = useState(null);
    const [isChecking, setIsChecking] = useState(true);
    
    // État du chat
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const messagesEndRef = useRef(null);
    const isInitializedRef = useRef(false);

    // Vérifier la connexion au backend et charger les conversations
    useEffect(() => {
        if (isInitializedRef.current) return;
        isInitializedRef.current = true;
        
        const initialize = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/health`);
                if (response.ok) {
                    setIsConnected(true);
                    setError(null);
                } else {
                    setIsConnected(false);
                    setError('Backend non accessible.');
                    return;
                }
            } catch (err) {
                setIsConnected(false);
                setError('Backend non accessible.');
                return;
            }

            // Séparé du try/catch de la connexion
            await checkAuthAndLoadConversations();
        };

        initialize();
    }, []);

    const checkBackendConnection = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/health`);
            if (response.ok) {
                setIsConnected(true);
                setError(null);
            }
        } catch (err) {
            setIsConnected(false);
            setError('Backend non accessible. Vérifiez que le serveur Python est lancé.');
        }
    };

    const checkAuthAndLoadConversations = async () => {
        try {
            const authResponse = await fetch(`${API_BASE_URL}/api/auth/me`, {
                credentials: 'include'
            });

            if (!authResponse.ok) {
                // ✅ Vider le state avant de passer en mode temporaire
                setConversations([]);
                setMessages([]);
                setCurrentConversation({ id: null, title: 'Conversation temporaire' });
                setIsChecking(false);
                return;
            }

            await loadConversations();
            setIsChecking(false);
        } catch (err) {
            setConversations([]);
            setMessages([]);
            setCurrentConversation({ id: null, title: 'Conversation temporaire' });
            setIsChecking(false);
        }
    };

    const loadConversations = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/conversations`, {
                credentials: 'include'
            });
            if (response.ok) {
                const data = await response.json();
                setConversations(data);
                if (data.length > 0 && !currentConversation) {
                    selectConversation(data[0].id);
                } else if (data.length === 0 && !currentConversation) {
                    // Créer une première conversation si aucune n'existe
                    const newResponse = await fetch(`${API_BASE_URL}/api/conversations`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify({ 
                            title: `Conversation ${new Date().toLocaleDateString('fr-FR')}`
                        })
                    });
                    
                    if (newResponse.ok) {
                        const newConv = await newResponse.json();
                        setConversations([newConv]);
                        setCurrentConversation(newConv);
                        setMessages([]);
                    }
                }
            } else if (data.length === 0 && !currentConversation) {
                // Créer une première conversation si aucune n'existe
                const newResponse = await fetch(`${API_BASE_URL}/api/conversations`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ 
                        title: `Conversation ${new Date().toLocaleDateString('fr-FR')}`
                    })
                });
            }
        } catch (err) {
            console.error('Erreur lors du chargement des conversations:', err);
        }
    };

    const createNewConversation = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/conversations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ 
                    title: `Conversation ${new Date().toLocaleDateString('fr-FR')}`
                })
            });
            
            if (response.ok) {
                const newConv = await response.json();
                setConversations(prev => [newConv, ...prev]);
                // Sélectionner immédiatement la nouvelle conversation
                setCurrentConversation(newConv);
                setMessages([]);
                setInputValue('');
                setError(null);
            }
        } catch (err) {
            console.error('Erreur:', err);
            setError('Impossible de créer une conversation');
        }
    };

    const selectConversation = async (convId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/conversations/${convId}`, {
                credentials: 'include',
            }
            );
            if (response.ok) {
                const conversation = await response.json();
                setCurrentConversation(conversation);
                
                // Convertir les messages de la BD au format frontend
                const formattedMessages = (conversation.messages || []).map((msg, index) => ({
                    id: index + 1,
                    text: msg.content,
                    sender: msg.role === 'user' ? 'user' : 'bot'
                }));
                
                setMessages(formattedMessages);
                setInputValue('');
                setError(null);
            }
        } catch (err) {
            console.error('Erreur:', err);
        }
    };

    const deleteConversation = async (convId, e) => {
        e.stopPropagation();
        
        try {
            await fetch(`${API_BASE_URL}/api/conversations/${convId}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            
            const updated = conversations.filter(c => c.id !== convId);
            setConversations(updated);
            
            if (currentConversation?.id === convId) {
                if (updated.length > 0) {
                    selectConversation(updated[0].id);
                } else {
                    setCurrentConversation(null);
                    setMessages([]);
                }
            }
        } catch (err) {
            console.error('Erreur:', err);
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        
        if (!inputValue.trim()) return;

        if (!isConnected) {
            setError('Serveur non connecté. Relancez le backend Python.');
            return;
        }

        if (!currentConversation) {
            setError('Sélectionnez ou créez une conversation.');
            return;
        }

        // Ajouter le message de l'utilisateur
        const userMessage = {
            id: messages.length + 1,
            text: inputValue,
            sender: 'user'
        };

        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInputValue('');
        setIsLoading(true);
        setError(null);

        try {
            // Construire l'historique complet avec tous les messages
            const messageHistory = newMessages
                .map(msg => ({
                    role: msg.sender === 'user' ? 'user' : 'assistant',
                    content: msg.text
                }));

            // Appel au backend
            const response = await fetch(`${API_BASE_URL}/api/chat/message`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    conversation_id: currentConversation?.id || null, // 👈 null si non connecté
                    messages: messageHistory,
                    temperature: 0.7,
                    max_tokens: 2000
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Erreur du serveur');
            }

            const data = await response.json();

            // Ajouter la réponse du bot
            const botMessage = {
                id: newMessages.length + 1,
                text: data.response,
                sender: 'bot'
            };

            setMessages(prev => [...prev, botMessage]);
            setError(null);

        } catch (err) {
            console.error('Erreur:', err);
            
            let errorText = 'Erreur lors de la communication avec le serveur.';
            
            if (err.message.includes('Failed to fetch')) {
                errorText = 'Impossible de se connecter. Vérifiez que le backend est lancé sur http://localhost:8000';
                setIsConnected(false);
            } else {
                errorText = err.message || errorText;
            }

            setError(errorText);
            
            // Retirer le message utilisateur en cas d'erreur
            setMessages(prev => prev.slice(0, -1));
        } finally {
            setIsLoading(false);
        }
    };
    if (isChecking) {
        return (
            <>
                <Header />
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'center', 
                    alignItems: 'center', 
                    height: '100vh' 
                }}>
                    <p>Chargement...</p>
                </div>
            </>
        );
    }

    return (
        <>
            <Header />
            <div className="chat-layout">
                {/* Sidebar */}
                <aside className={`chat-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
                    <div className="sidebar-header">
                        <h3>Ares Chat</h3>
                        <button className="btn-new-chat" onClick={createNewConversation} title="Nouvelle conversation">
                            ➕
                        </button>
                    </div>

                    <div className="conversations-list">
                        {conversations.length === 0 ? (
                            <p className="no-conversations">Aucune conversation. Créez-en une !</p>
                        ) : (
                            conversations.map((conv) => (
                                <div
                                    key={conv.id}
                                    className={`conversation-item ${currentConversation?.id === conv.id ? 'active' : ''}`}
                                    onClick={() => selectConversation(conv.id)}
                                >
                                    <span className="conv-title">{conv.title}</span>
                                    <button
                                        className="btn-delete"
                                        onClick={(e) => deleteConversation(conv.id, e)}
                                        title="Supprimer"
                                    >
                                        🗑️
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </aside>

                {/* Zone principale */}
                <main className="chat-container">
                    {/* Bouton toggle sidebar */}
                    <button 
                        className="btn-toggle-sidebar"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        ☰
                    </button>

                    {/* Message d'erreur */}
                    {error && (
                        <div className="error-banner">
                            ⚠️ {error}
                        </div>
                    )}

                    {/* Zone de messages */}
                    <div className="messages-area">
                        {messages.length === 0 && (
                            <div className="welcome-message">
                                <h2>Bienvenue 👋</h2>
                                <p>Bonjour ! Je suis Ares, votre assistant IA. Posez-moi une question pour commencer !</p>
                            </div>
                        )}
                        
                        {messages.map((message) => (
                            <div 
                                key={message.id} 
                                className={`message ${message.sender}`}
                            >
                                <div className="message-wrapper">
                                    {message.sender === 'bot' && <span className="bot-icon"></span>}
                                    <div className={`message-content ${message.sender}`}>
                                        {message.sender === 'bot' ? (
                                            <ReactMarkdown>{message.text}</ReactMarkdown>
                                        ) : (
                                            <p>{message.text}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                        
                        {isLoading && (
                            <div className="message bot">
                                <div className="message-wrapper">
                                    <div className="typing-indicator">
                                        <span></span>
                                        <span></span>
                                        <span></span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Footer avec input */}
                    <div className="chat-footer">
                        <form className="chat-input-form" onSubmit={handleSendMessage}>
                            <input 
                                type="text"
                                placeholder={isConnected ? "Écris ton message..." : "Serveur non connecté..."}
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                disabled={isLoading || !isConnected}
                                className="chat-input"
                            />
                        </form>
                        <div className="status-bar">
                            <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
                                <span className="status-indicator"></span>
                                {isConnected ? 'Online' : 'Offline'}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </>
    )
}
