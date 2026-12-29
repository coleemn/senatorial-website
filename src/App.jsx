import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Manifesto from './components/Manifesto';
import VideoSection from './components/VideoSection';
import Priorities from './components/Priorities';
import DownloadManifesto from './components/DownloadManifesto';
import Updates from './components/Updates';
import SupportCampaign from './components/SupportCampaign';
import Contact from './components/Contact';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import AdminDashboard from './components/AdminDashboard';
import AdminLogin from './components/AdminLogin';
import { VideoProvider, useVideos } from './context/VideoContext';

function getCurrentRoute() {
  if (typeof window === 'undefined') return 'public';
  const path = window.location.pathname;
  const hash = window.location.hash;

  if (path === '/admin/login' || path === '/admin/login/' || hash === '#admin/login') {
    return 'admin-login';
  }
  if (path === '/admin' || path.startsWith('/admin/') || hash === '#admin') {
    return 'admin';
  }
  return 'public';
}

function AppRoutes() {
  const { adminAuthenticated, authChecked } = useVideos();
  const [route, setRoute] = useState(getCurrentRoute);

  const navigate = (nextPath, replace = false) => {
    if (replace) {
      window.history.replaceState({}, '', nextPath);
    } else {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(getCurrentRoute());
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const syncRoute = () => setRoute(getCurrentRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Redirect unauthenticated visitors attempting to access /admin -> /admin/login
  useEffect(() => {
    if (route === 'admin' && authChecked && !adminAuthenticated) {
      navigate('/admin/login', true);
    }
    if (route === 'admin-login' && authChecked && adminAuthenticated) {
      navigate('/admin', true);
    }
  }, [route, authChecked, adminAuthenticated]);

  if (route === 'admin-login') {
    return (
      <AdminLogin
        onSuccess={() => navigate('/admin', true)}
        onBackToSite={() => navigate('/')}
      />
    );
  }

  if (route === 'admin') {
    if (!authChecked) {
      return (
        <div className="admin-shell">
          <div className="admin-auth-card" style={{ marginTop: '12vh' }}>
            <Loader2 size={28} className="spin admin-auth-card__icon" aria-hidden="true" />
            <p>Verifying administrator session…</p>
          </div>
        </div>
      );
    }
    if (!adminAuthenticated) {
      return (
        <AdminLogin
          onSuccess={() => navigate('/admin', true)}
          onBackToSite={() => navigate('/')}
        />
      );
    }
    return (
      <AdminDashboard
        onClose={() => navigate('/')}
        onLoggedOut={() => navigate('/admin/login', true)}
      />
    );
  }

  return (
    <>
      <Navbar />
      <main id="main-content">
        <Hero />
        <About />
        <Manifesto />
        <VideoSection />
        <Priorities />
        <DownloadManifesto />
        <Updates />
        <SupportCampaign />
        <Contact />
      </main>
      <Footer onOpenAdmin={() => navigate('/admin/login')} />
      <WhatsAppButton />
    </>
  );
}

export default function App() {
  return (
    <VideoProvider>
      <AppRoutes />
    </VideoProvider>
  );
}
