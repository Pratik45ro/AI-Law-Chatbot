import './App.css'
import Navbar from './components/Navbar'
import HeaderBanner from './components/HeaderBanner'
import BadgesRow from './components/BadgesRow'
import ChatWidget from './components/ChatWidget'

function App() {
  return (
    <div className="page">
      <Navbar />
      <HeaderBanner />
      <main className="container">
        <h1 className="hero-title">Legal Chatbot: Your Legal Assistant</h1>
        <BadgesRow />
        <ChatWidget />
      </main>
    </div>
  )
}

export default App
