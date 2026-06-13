import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

function Navbar() {
  const { user, logout, deleteAccount } = useAuth()
  const location = useLocation()
  const isAbout = location.pathname === '/about'
  const navigate = useNavigate()
  return (
    <header className="navbar">
      <nav className="nav-inner container">
        <ul className="nav-links">
          <li><Link to="/">Home</Link></li>
          {!isAbout ? (<li><Link to="/about">About Us</Link></li>) : null}
        </ul>
        <div className="brand">
          <span>LawMate</span>
          {user ? (
            <span style={{ marginLeft: 12, fontSize: 12 }}>({user.email})</span>
          ) : null}
        </div>
        <div>
          {user ? (
            <>
              <button className="chat-btn" onClick={logout} title="Logout" style={{ marginRight: 8 }}>Logout</button>
              <button
                className="chat-btn"
                title="Delete Account"
                onClick={async () => {
                  const ok = window.confirm('Delete your account and all chat data? This cannot be undone.')
                  if (!ok) return
                  await deleteAccount()
                  navigate('/register')
                }}
              >
                Delete Account
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="chat-btn" style={{ marginRight: 8 }}>Login</Link>
              <Link to="/register" className="chat-btn">Register</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

export default Navbar

