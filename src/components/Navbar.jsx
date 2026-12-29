import React, { useEffect, useState } from 'react';
import { ChevronRight, Heart, Menu, X } from 'lucide-react';
import { candidate, navigationLinks } from '../data/campaignData';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('#home');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = navigationLinks
      .map((link) => document.querySelector(link.href))
      .filter(Boolean);

    if (!sections.length || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target?.id) {
          setActiveId(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLinkClick = (href) => {
    setActiveId(href);
    setMenuOpen(false);
  };

  return (
    <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''}`}>
      <div className="container site-header__bar">
        <a
          href="#home"
          className="brand-link personal-brand"
          aria-label="Robert Mburu Njoroge — Back to Home"
          onClick={() => handleLinkClick('#home')}
        >
          <span className="personal-brand__monogram" aria-hidden="true">
            <img
              src={candidate.iconPath}
              alt=""
              width={42}
              height={42}
              className="personal-brand__avatar"
            />
          </span>
          <span className="personal-brand__text">
            <span className="personal-brand__name">{candidate.fullName}</span>
            <span className="personal-brand__role">Murang&apos;a Senate 2027</span>
          </span>
        </a>

        <nav className="nav-desktop" aria-label="Primary navigation">
          {navigationLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`nav-link ${activeId === link.href ? 'nav-link--active' : ''}`}
              aria-current={activeId === link.href ? 'page' : undefined}
              onClick={() => handleLinkClick(link.href)}
            >
              {link.label}
            </a>
          ))}
          <a href="#support" className="btn btn--forest nav-cta">
            <Heart size={15} aria-hidden="true" />
            <span>Contribute</span>
          </a>
        </nav>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      <div
        id="mobile-navigation"
        className={`nav-mobile ${menuOpen ? 'nav-mobile--open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <div className="nav-mobile__inner">
          <ul className="nav-mobile__list">
            {navigationLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  tabIndex={menuOpen ? 0 : -1}
                  className={`nav-mobile__link ${activeId === link.href ? 'nav-mobile__link--active' : ''}`}
                  onClick={() => handleLinkClick(link.href)}
                >
                  <span>{link.label}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </a>
              </li>
            ))}
            <li>
              <a
                href="#support"
                tabIndex={menuOpen ? 0 : -1}
                className="btn btn--gold nav-mobile__cta"
                onClick={() => setMenuOpen(false)}
              >
                <Heart size={16} aria-hidden="true" />
                <span>Support the Campaign</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
