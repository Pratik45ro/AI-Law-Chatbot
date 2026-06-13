import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { getUserScopedKey, readUserData, writeUserData } from '../utils/db'

const CHATS_KEY = 'chats:v1'

function ChatWidget() {
  const { user } = useAuth()
  const userId = user?.id

  const [menuOpen, setMenuOpen] = useState(false)
  const [chats, setChats] = useState([])
  const [currentChatId, setCurrentChatId] = useState(null)
  const [input, setInput] = useState('')
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    if (!userId) return
    const saved = readUserData(userId, CHATS_KEY, [])
    if (!saved || saved.length === 0) {
      const initial = createNewChatWithWelcome()
      setChats([initial])
      setCurrentChatId(initial.id)
      writeUserData(userId, CHATS_KEY, [initial])
    } else {
      setChats(saved)
      setCurrentChatId(saved[0]?.id || null)
    }
  }, [userId])

  const currentChat = useMemo(() => chats.find(c => c.id === currentChatId) || null, [chats, currentChatId])

  function createNewChatWithWelcome() {
    return {
      id: 'c_' + Math.random().toString(36).slice(2) + Date.now().toString(36),
      title: 'New chat',
      createdAt: Date.now(),
      messages: [
        { id: 'm_' + Math.random().toString(36).slice(2), role: 'bot', content: "Hi, I'm LawMate. What legal advice do you need?", ts: Date.now() }
      ]
    }
  }

  function persist(updated) {
    setChats(updated)
    if (userId) writeUserData(userId, CHATS_KEY, updated)
  }

  function handleNewChat() {
    const created = createNewChatWithWelcome()
    const updated = [created, ...chats]
    persist(updated)
    setCurrentChatId(created.id)
    setMenuOpen(false)
  }

  function handleSelectChat(id) {
    setCurrentChatId(id)
    setMenuOpen(false)
  }

  function handleDeleteChat(id) {
    let updated = chats.filter(c => c.id !== id)
    if (updated.length === 0) {
      const created = createNewChatWithWelcome()
      updated = [created]
      setCurrentChatId(created.id)
    } else if (currentChatId === id) {
      setCurrentChatId(updated[0].id)
    }
    persist(updated)
  }

  function handleClearHistory() {
    const created = createNewChatWithWelcome()
    const updated = [created]
    persist(updated)
    setCurrentChatId(created.id)
  }

  function handleSend() {
    if (!input.trim() || !currentChat) return
    const msg = { id: 'm_' + Math.random().toString(36).slice(2), role: 'user', content: input.trim(), ts: Date.now() }
    const updated = chats.map(c => c.id === currentChat.id ? { ...c, messages: [...c.messages, msg] } : c)
    persist(updated)
    setInput('')
  }

  const containerStyle = maximized
    ? { position: 'fixed', inset: 0, zIndex: 1000 }
    : { position: 'relative' }

  const bodyStyle = maximized
    ? { background: '#000', height: 'calc(100vh - 160px)', padding: 16, overflow: 'auto' }
    : undefined

  return (
    <section className="chat" style={containerStyle}>
      <div className="chat-header">
        <button className="chat-btn" aria-label="menu" onClick={() => setMenuOpen(v => !v)}>≡</button>
        <div className="chat-controls">
          <button
            title={maximized ? 'minimize' : 'maximize'}
            className="chat-btn"
            onClick={() => setMaximized(v => !v)}
          >
            {maximized ? '⤵' : '⤴'}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div style={{ position: 'absolute', top: 38, left: 8, zIndex: 5, background: '#f8f6f2', border: '1px solid #e3ded5', borderRadius: 8, padding: 8, width: 260, maxHeight: 280, overflow: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong>History</strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="auth-btn" onClick={handleNewChat}>New Chat</button>
              <button className="auth-btn" onClick={handleClearHistory} title="Clear all">Clear</button>
            </div>
          </div>
          {chats.length === 0 ? (
            <div style={{ fontSize: 14, color: '#555' }}>No chats yet</div>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {chats.map(c => (
                <li key={c.id}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      onClick={() => handleSelectChat(c.id)}
                      style={{ flex: 1, textAlign: 'left', background: c.id === currentChatId ? '#fff7ea' : '#fff', border: '1px solid #e3ded5', borderRadius: 6, padding: '8px 10px', cursor: 'pointer' }}
                    >
                      {c.title || 'Chat'}
                    </button>
                    <button
                      title="Delete chat"
                      onClick={() => handleDeleteChat(c.id)}
                      style={{ background: '#fde7e7', border: '1px solid #f2c1c1', color: '#a52828', borderRadius: 6, padding: '8px 10px', cursor: 'pointer' }}
                    >
                      🗑
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      <div className="chat-body" style={bodyStyle}>
        {(currentChat?.messages || []).map(m => (
          m.role === 'bot' ? (
            <div key={m.id} className="bot-bubble">{m.content}</div>
          ) : (
            <div key={m.id} style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
              <div style={{ background: '#e6b75e', color: '#1f1f1f', padding: '8px 12px', borderRadius: 12, maxWidth: '80%' }}>{m.content}</div>
            </div>
          )
        ))}
      </div>
      <div className="chat-input">
        <input placeholder="Type your message..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleSend() }} />
        <div className="input-actions">
          <button className="icon-btn" title="send" onClick={handleSend}>➤</button>
        </div>
      </div>
    </section>
  )
}

export default ChatWidget

