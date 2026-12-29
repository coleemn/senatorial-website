import React from 'react';
import { ChevronDown } from 'lucide-react';
import Reveal from './Reveal';
import { faqItems } from '../data/campaignData';

export default function FaqSection() {
  return (
    <section id="faq" className="section" aria-labelledby="faq-heading">
      <div className="container">
        <Reveal>
          <div className="section-header">
            <span className="eyebrow">Key Information</span>
            <h2 id="faq-heading" className="section-title">
              Frequently Asked Questions
            </h2>
            <p className="section-lead">
              Direct, factual answers about Robert Mburu Njoroge, his public health leadership
              background, and the Murang&apos;a Transformation Manifesto.
            </p>
            <div className="gold-rule" aria-hidden="true" />
          </div>
        </Reveal>

        <div className="faq-list">
          {faqItems.map((item) => (
            <details key={item.id} className="faq-item">
              <summary className="faq-item__summary">
                <span>{item.question}</span>
                <ChevronDown size={18} className="faq-item__chevron" aria-hidden="true" />
              </summary>
              <div className="faq-item__answer">
                <p>{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
