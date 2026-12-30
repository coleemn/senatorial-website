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
import FaqSection from './components/FaqSection';
import Contact from './components/Contact';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import AdminDashboard from './components/AdminDashboard';
import AdminLogin from './components/AdminLogin';
import VolunteerPage from './components/VolunteerPage';
import { VideoProvider, useVideos } from './context/VideoContext';
import { siteMeta } from './data/campaignData';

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
  if (path === '/volunteer' || path === '/volunteer/' || hash === '#volunteer') {
    return 'volunteer';
  }
  return 'public';
}

function AppRoutes({ initialRoute }) {
  const { adminAuthenticated, authChecked } = useVideos();
  const [route, setRoute] = useState(() => initialRoute || getCurrentRoute());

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

  // Dynamically keep page title, description, robots directive, and canonical tag accurate per route
  useEffect(() => {
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const descMeta = document.querySelector('meta[name="description"]');
    const canonicalLink = document.querySelector('link[rel="canonical"]');

    if (route === 'admin-login') {
      document.title = siteMeta.adminLoginTitle;
      if (robotsMeta) robotsMeta.setAttribute('content', 'noindex, nofollow, noarchive');
      if (canonicalLink) canonicalLink.setAttribute('href', `${siteMeta.canonicalOrigin}/admin/login`);
    } else if (route === 'admin') {
      document.title = siteMeta.adminDashboardTitle;
      if (robotsMeta) robotsMeta.setAttribute('content', 'noindex, nofollow, noarchive');
      if (canonicalLink) canonicalLink.setAttribute('href', `${siteMeta.canonicalOrigin}/admin`);
    } else if (route === 'volunteer') {
      document.title = siteMeta.volunteerTitle;
      if (descMeta) descMeta.setAttribute('content', siteMeta.volunteerDescription);
      if (robotsMeta) robotsMeta.setAttribute('content', 'index, follow, max-image-preview:large');
      if (canonicalLink) canonicalLink.setAttribute('href', `${siteMeta.canonicalOrigin}/volunteer`);
    } else {
      document.title = siteMeta.title;
      if (descMeta) descMeta.setAttribute('content', siteMeta.description);
      if (robotsMeta) robotsMeta.setAttribute('content', 'index, follow, max-image-preview:large');
      if (canonicalLink) canonicalLink.setAttribute('href', siteMeta.canonicalUrl);
    }
  }, [route]);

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

  if (route === 'volunteer') {
    return <VolunteerPage onBackToHome={() => navigate('/')} />;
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
        <SupportCampaign onOpenVolunteer={() => navigate('/volunteer')} />
        <FaqSection />
        <Contact />
      </main>
      <Footer
        onOpenAdmin={() => navigate('/admin/login')}
        onOpenVolunteer={() => navigate('/volunteer')}
      />
      <WhatsAppButton />
    </>
  );
}

export default function App({ initialRoute }) {
  return (
    <VideoProvider>
      <AppRoutes initialRoute={initialRoute} />
    </VideoProvider>
  );
}
