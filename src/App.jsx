import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import Projects from './components/Projects';
import Experience from './components/Experience';
import Education from './components/Education';
import Certificates from './components/Certificates';
import Contact from './components/Contact';
import Feedback from './components/Feedback';
import Footer from './components/Footer';
import ChatBot from './components/ChatBot';
import SmoothScroll from './components/fx/SmoothScroll';
import Cursor from './components/fx/Cursor';
import ScrollProgress from './components/fx/ScrollProgress';
import { ThemeProvider } from './ThemeContext';
import './App.css';

function App() {
  return (
    <ThemeProvider>
      <SmoothScroll />
      <ScrollProgress />
      <Navbar />
      <main>
        <Hero />
        <About />
        <Skills />
        <Projects />
        <Experience />
        <Education />
        <Certificates />
        <Contact />
        <Feedback />
      </main>
      <Footer />
      <ChatBot />
      <Cursor />
      <div className="grain" aria-hidden="true" />
    </ThemeProvider>
  );
}

export default App;
