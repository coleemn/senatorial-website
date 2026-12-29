import React, { useState } from 'react';
import { CheckCircle2, Download, ExternalLink, FileText, Info, Printer } from 'lucide-react';
import Reveal from './Reveal';
import { candidate, manifestoDocument } from '../data/campaignData';

export default function DownloadManifesto() {
  const [status, setStatus] = useState(null);
  const [checking, setChecking] = useState(false);

  /**
   * Checks whether the real PDF file is present at /documents/muranga-transformation-manifesto.pdf.
   * Note: Vite SPA dev server returns index.html (200 OK) for missing files,
   * so we verify the Content-Type includes "pdf" to prevent broken downloads.
   */
  const checkPdfExists = async () => {
    const response = await fetch(manifestoDocument.filePath, { method: 'HEAD' });
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    return response.ok && contentType.includes('pdf');
  };

  const handlePdfAction = async (mode) => {
    setChecking(true);
    setStatus(null);

    try {
      const exists = await checkPdfExists();
      if (!exists) {
        setStatus({
          type: 'info',
          message: `The official PDF has not been added yet. Place your file at ${manifestoDocument.expectedDiskPath} and refresh — both Download and View will activate automatically.`,
        });
        return;
      }

      if (mode === 'download') {
        const link = document.createElement('a');
        link.href = manifestoDocument.filePath;
        link.download = manifestoDocument.downloadFileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setStatus({
          type: 'success',
          message: 'Download started for the official Murang’a Transformation Manifesto PDF.',
        });
      } else {
        window.open(manifestoDocument.filePath, '_blank', 'noopener,noreferrer');
        setStatus({
          type: 'success',
          message: 'Opened the official Murang’a Transformation Manifesto PDF in a new tab.',
        });
      }
    } catch {
      setStatus({
        type: 'info',
        message: `Could not reach ${manifestoDocument.filePath}. Ensure the official PDF is placed at ${manifestoDocument.expectedDiskPath}.`,
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <section
      id="download-manifesto"
      className="section section--surface"
      aria-labelledby="download-heading"
    >
      <div className="container">
        <Reveal>
          <div className="download-card">
            <div className="download-card__visual">
              <div className="doc-mockup" aria-hidden="true">
                <div>
                  <span className="doc-mockup__label">
                    {candidate.partyShort} &bull; {candidate.partyMotto}
                  </span>
                  <div className="doc-mockup__bar" />
                  <p className="doc-mockup__title">{manifestoDocument.title}</p>
                </div>
                <div className="doc-mockup__foot">
                  <span>{candidate.fullName.split(' ').slice(-1)[0]} 2027</span>
                  <span>PDF</span>
                </div>
              </div>
            </div>

            <div className="download-card__content">
              <span className="eyebrow" style={{ marginBottom: 0 }}>
                Official Document
              </span>
              <h2 id="download-heading" className="download-card__title">
                Read &amp; Download the {manifestoDocument.title}
              </h2>
              <p className="download-card__text">
                Access the full {manifestoDocument.subtitle} for offline reading, community
                discussions, and direct verification of all six pillars and commitments.
              </p>

              <div className="download-card__meta">
                <span>
                  <FileText size={16} aria-hidden="true" />
                  Format: <strong>PDF Document (~713 KB)</strong>
                </span>
                <span>
                  Edition: <strong>2027 Official Campaign Manifesto</strong>
                </span>
              </div>

              <div className="download-card__buttons">
                <a
                  href={manifestoDocument.filePath}
                  download={manifestoDocument.downloadFileName}
                  className="btn btn--forest"
                  aria-disabled={checking}
                  onClick={(e) => {
                    e.preventDefault();
                    handlePdfAction('download');
                  }}
                >
                  <Download size={18} aria-hidden="true" />
                  <span>{checking ? 'Checking PDF…' : 'Download Manifesto'}</span>
                </a>

                <a
                  href={manifestoDocument.filePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--outline-dark"
                  aria-disabled={checking}
                  onClick={(e) => {
                    e.preventDefault();
                    handlePdfAction('view');
                  }}
                >
                  <ExternalLink size={17} aria-hidden="true" />
                  <span>View Manifesto</span>
                </a>

                <button
                  type="button"
                  className="btn btn--outline-dark"
                  onClick={() => window.print()}
                >
                  <Printer size={17} aria-hidden="true" />
                  <span>Print One-Page Summary</span>
                </button>
              </div>

              {status && (
                <div
                  className={`status-banner status-banner--${status.type}`}
                  role="status"
                  aria-live="polite"
                >
                  {status.type === 'success' ? (
                    <CheckCircle2 size={18} aria-hidden="true" />
                  ) : (
                    <Info size={18} aria-hidden="true" />
                  )}
                  <span>{status.message}</span>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
