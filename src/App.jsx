import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Manifesto from './components/Manifesto';
import Priorities from './components/Priorities';
import DownloadManifesto from './components/DownloadManifesto';
import Updates from './components/Updates';
import Contact from './components/Contact';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';

export default function App() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <Hero />
        <About />
        <Manifesto />
        <Priorities />
        <DownloadManifesto />
        <Updates />
        <Contact />
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
