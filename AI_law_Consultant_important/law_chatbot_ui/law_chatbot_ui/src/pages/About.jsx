// src/pages/About.jsx
import Navbar from "../components/Navbar";

function About() {
  return (
    <>
      <Navbar />
      <main className="about-container">
        <h1 className="hero-title">About LawMate</h1>

        <section className="about-card about-hero">
          <div className="about-kicker">Your AI-powered legal assistant</div>
          <p className="about-lead">
            LawMate makes Indian laws easier to understand. Get instant, reliable, and
            easy-to-read information about land disputes and traffic rules — anytime, anywhere.
          </p>
        </section>

        <section className="about-section">
          <h2 className="about-h2">Our Story</h2>
          <p className="about-text">
            We’re IT engineering students who saw how hard it is to find clear, trustworthy legal guidance.
            We combined our passion for technology and social impact to build LawMate, a chatbot powered by
            Natural Language Processing to deliver quick, accurate answers tailored to real Indian legal scenarios.
          </p>
        </section>

        <section className="about-section">
          <h2 className="about-h2">Why LawMate?</h2>
          <div className="about-grid">
            <div className="about-card">
              <h3 className="about-h3">Instant assistance</h3>
              <p className="about-text">Real-time answers for land and traffic law queries.</p>
            </div>
            <div className="about-card">
              <h3 className="about-h3">Focused expertise</h3>
              <p className="about-text">Built for the most common public concerns.</p>
            </div>
            <div className="about-card">
              <h3 className="about-h3">Simple & friendly</h3>
              <p className="about-text">No legal jargon — just clear explanations.</p>
            </div>
            <div className="about-card">
              <h3 className="about-h3">Free for everyone</h3>
              <p className="about-text">We believe basic legal knowledge should be accessible.</p>
            </div>
          </div>
        </section>

        <section className="about-section">
          <h2 className="about-h2">Our Mission</h2>
          <p className="about-text">
            Make legal knowledge accessible and understandable for every Indian citizen. Awareness of rights and
            duties is the first step toward justice — and LawMate helps everyone handle everyday legal challenges confidently.
          </p>
        </section>

        <section className="about-section">
          <h2 className="about-h2">Who We Are</h2>
          <p className="about-text">
            A team of four IT engineering students using AI, web development, and legal research to build
            practical tools that make a difference across India.
          </p>
        </section>

        <section className="about-card about-disclaimer">
          <h3 className="about-h3">Disclaimer</h3>
          <p className="about-text">
            LawMate provides general legal information and is not a substitute for professional legal advice.
            For personalized assistance, please consult a qualified lawyer.
          </p>
        </section>
      </main>
    </>
  );
}

export default About;