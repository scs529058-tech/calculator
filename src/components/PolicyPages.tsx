import React, { useState } from 'react';
import { ActiveTab } from '../types/math';
import { useTheme } from '../context/ThemeContext';
import { ArrowLeft, Mail, ShieldCheck, FileText, Info, CheckCircle2 } from 'lucide-react';

interface PolicyPageProps {
  page: 'about' | 'contact' | 'privacy' | 'terms';
  onNavigate: (tab: ActiveTab) => void;
}

export const PolicyPages: React.FC<PolicyPageProps> = ({ page, onNavigate }) => {
  const { isLight } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Feedback');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  const headingClass = isLight ? 'text-slate-900' : 'text-white';
  const bodyClass = isLight ? 'text-slate-700' : 'text-slate-300';
  const mutedClass = isLight ? 'text-slate-500' : 'text-slate-400';
  const cardClass = isLight
    ? 'border-slate-200/90 bg-white shadow-xs'
    : 'border-white/[0.08] bg-[#0a1021]/80';
  const dividerClass = isLight ? 'border-slate-200' : 'border-white/[0.08]';

  const PageIcon =
    page === 'about'
      ? Info
      : page === 'contact'
        ? Mail
        : page === 'privacy'
          ? ShieldCheck
          : FileText;

  return (
    <article className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-10 sm:py-16 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className={`inline-flex items-center gap-2 text-xs font-semibold transition ${
          isLight ? 'text-slate-600 hover:text-blue-700' : 'text-slate-400 hover:text-sky-300'
        }`}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Home</span>
      </button>

      <header className={`space-y-3 border-b pb-6 ${dividerClass}`}>
        <div className={`inline-flex items-center gap-2 text-xs font-semibold ${isLight ? 'text-blue-700' : 'text-sky-300'}`}>
          <PageIcon className="h-4 w-4" />
          <span>
            {page === 'about' && 'About GenMath'}
            {page === 'contact' && 'Contact & Support'}
            {page === 'privacy' && 'Privacy & Data Practices'}
            {page === 'terms' && 'Terms of Use'}
          </span>
        </div>

        <h1 className={`font-display text-3xl sm:text-4xl font-bold tracking-tight ${headingClass}`}>
          {page === 'about' && 'Making rigorous mathematics clear and interactive'}
          {page === 'contact' && 'Get in touch with GenMath'}
          {page === 'privacy' && 'Privacy Policy'}
          {page === 'terms' && 'Terms of Service'}
        </h1>

        <p className={`text-xs ${mutedClass}`}>
          Last updated: December 2026
        </p>
      </header>

      {/* ABOUT */}
      {page === 'about' && (
        <div className={`space-y-6 text-[15px] leading-relaxed ${bodyClass}`}>
          <p>
            GenMath is an educational mathematics platform designed for students, educators, and engineers who want step-by-step explanations alongside interactive computation. Rather than presenting isolated black-box answers, every module pairs exact notation with visual geometry and written reference material.
          </p>

          <section className="space-y-3">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>What GenMath Offers</h2>
            <p>
              Our workspace spans symbolic algebra and polynomial long division (CAS), 2D and 3D function graphing with adjustable decimal precision, calculus differentiation and integration, complex roots of unity on the Argand plane, orthogonal vector projections, linear algebra matrix operations, probability and statistics models, and numerical root-finding solvers.
            </p>
            <p>
              Alongside each tool, our Mathematics Reference Library publishes original tutorials with worked examples, common mistake checklists, and frequently asked questions so learners understand why each method works—not merely what button to press.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>Editorial & Accuracy Standards</h2>
            <p>
              Every tutorial and worked example in the GenMath Guides section is written to align with standard university and secondary mathematics curricula. Results from symbolic and numerical tools should always be cross-checked against domain constraints, angle modes (RAD vs. DEG), and problem assumptions.
            </p>
          </section>

          <div className={`flex flex-wrap gap-3 pt-4 border-t ${dividerClass}`}>
            <button
              type="button"
              onClick={() => onNavigate('guides')}
              className={`rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                isLight
                  ? 'bg-blue-600 text-white hover:bg-blue-500'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              Browse Math Guides
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className={`rounded-full border px-5 py-2.5 text-xs font-semibold transition ${
                isLight
                  ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  : 'border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]'
              }`}
            >
              Contact Us
            </button>
          </div>
        </div>
      )}

      {/* CONTACT */}
      {page === 'contact' && (
        <div className={`space-y-6 text-[15px] leading-relaxed ${bodyClass}`}>
          <p>
            Questions about a tutorial, feedback on a calculation tool, error reports, or partnership inquiries are always welcome. Use the form below to prepare your message, and we will review it as promptly as possible.
          </p>

          {submitted ? (
            <div className={`rounded-2xl border p-6 space-y-3 ${isLight ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'}`}>
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <CheckCircle2 className="h-5 w-5" />
                <span>Message Draft Prepared</span>
              </div>
              <p className="text-sm leading-relaxed">
                Thank you, {name}. Your note regarding <strong>{topic}</strong> has been validated locally in your browser. Because GenMath does not operate an unauthenticated contact relay server, no external email has been transmitted automatically—please keep a copy of your message or reach the site operator through your hosting or account channel.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setEmail('');
                  setMessage('');
                }}
                className="text-xs font-semibold underline underline-offset-4"
              >
                Write another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className={`rounded-2xl border p-6 space-y-4 ${cardClass}`}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs font-semibold">
                  <span className={headingClass}>Your Name</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-normal focus:outline-hidden ${
                      isLight
                        ? 'border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-400'
                        : 'border-white/10 bg-white/[0.04] text-slate-100 focus:border-sky-400/60'
                    }`}
                  />
                </label>
                <label className="space-y-1.5 text-xs font-semibold">
                  <span className={headingClass}>Email Address</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-normal focus:outline-hidden ${
                      isLight
                        ? 'border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-400'
                        : 'border-white/10 bg-white/[0.04] text-slate-100 focus:border-sky-400/60'
                    }`}
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-semibold">
                <span className={headingClass}>Topic</span>
                <select
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-normal focus:outline-hidden ${
                    isLight
                      ? 'border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-400'
                      : 'border-white/10 bg-[#0d152a] text-slate-100 focus:border-sky-400/60'
                  }`}
                >
                  <option>General Feedback</option>
                  <option>Report a Calculation Error</option>
                  <option>Suggest a Math Guide Topic</option>
                  <option>Privacy & Account Request</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-semibold">
                <span className={headingClass}>Message</span>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Share the equation, guide title, or question you would like help with..."
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-normal focus:outline-hidden resize-y ${
                    isLight
                      ? 'border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-400'
                      : 'border-white/10 bg-white/[0.04] text-slate-100 focus:border-sky-400/60'
                  }`}
                />
              </label>

              <button
                type="submit"
                className={`rounded-full px-6 py-2.5 text-xs font-semibold transition ${
                  isLight
                    ? 'bg-blue-600 text-white hover:bg-blue-500'
                    : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                }`}
              >
                Send Message
              </button>
            </form>
          )}

          <p className={`text-xs ${mutedClass}`}>
            For account data deletion or calculation history removal, you can also clear your saved entries directly inside the Account &amp; History drawer in the top bar.
          </p>
        </div>
      )}

      {/* PRIVACY POLICY */}
      {page === 'privacy' && (
        <div className={`space-y-6 text-[15px] leading-relaxed ${bodyClass}`}>
          <p>
            This Privacy Policy explains how GenMath collects, uses, stores, and protects information when you visit our website and use our mathematical calculators, reference guides, and optional cloud-sync features.
          </p>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>1. Local Storage & Guest Usage</h2>
            <p>
              You can use GenMath calculators, graphing canvases, CAS modules, and math guides without creating an account. In guest mode, preferences such as your selected theme and calculation history are stored solely inside your browser’s local storage on your device.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>2. Optional Accounts & Cloud Sync</h2>
            <p>
              If you choose to sign in via Google Authentication (powered by Firebase Authentication), we receive your basic account profile details (such as display name, email address, and profile avatar URL) to associate your saved calculation history with your account in Cloud Firestore. You may delete individual items, clear your entire history, or sign out at any time from the Account drawer.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>3. Advertising & Third-Party Cookies (Google AdSense)</h2>
            <p>
              We use third-party advertising vendors, including Google AdSense, to help support free access to our educational guides and tools. Third-party vendors, including Google, use cookies to serve ads based on a user’s prior visits to this website or other websites.
            </p>
            <p>
              Google’s use of advertising cookies enables it and its partners to serve ads to users based on their visit to GenMath and/or other sites on the Internet. Users may opt out of personalized advertising by visiting{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className={isLight ? 'text-blue-700 underline underline-offset-2' : 'text-sky-300 underline underline-offset-2'}
              >
                Google Ads Settings
              </a>
              , or opt out of a third-party vendor’s use of cookies for personalized advertising by visiting{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className={isLight ? 'text-blue-700 underline underline-offset-2' : 'text-sky-300 underline underline-offset-2'}
              >
                www.aboutads.info/choices
              </a>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>4. AI Tutor Prompts & Uploaded Photos</h2>
            <p>
              When you submit a question or attach a photo of a homework problem in the AI Assistant tab, that prompt or image is transmitted securely to our backend service solely to generate your mathematical explanation. Please avoid uploading sensitive personal documents, government IDs, or private information.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>5. Children’s Privacy</h2>
            <p>
              GenMath is an educational tool intended for general student and academic audiences. We do not knowingly collect personal information from children under 13 without parental consent.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>6. Changes to This Policy</h2>
            <p>
              We may revise this Privacy Policy periodically as new features or regulatory requirements arise. Any updates will appear on this page with an updated revision date.
            </p>
          </section>
        </div>
      )}

      {/* TERMS OF SERVICE */}
      {page === 'terms' && (
        <div className={`space-y-6 text-[15px] leading-relaxed ${bodyClass}`}>
          <p>
            By accessing or using GenMath, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please discontinue use of the site.
          </p>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>1. Educational Use & Accuracy Disclaimer</h2>
            <p>
              GenMath’s calculators, symbolic engines, visualizations, tutorials, and AI-assisted explanations are provided solely for educational, reference, and exploratory purposes. While we strive for mathematical accuracy, computational software and AI outputs can occasionally contain rounding differences, edge-case omissions, or interpretation errors. Always verify critical engineering, financial, medical, or academic exam calculations independently.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>2. Acceptable Use</h2>
            <p>
              You agree not to abuse, disrupt, scrape excessively, attempt unauthorized access to backend APIs, or use the platform for unlawful purposes. When using the AI Assistant, do not submit harmful, infringing, or confidential third-party data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>3. Intellectual Property</h2>
            <p>
              All original written guides, interface design elements, brand graphics, and source code powering GenMath belong to the GenMath project and its creators. You may cite short excerpts of educational guides for non-commercial study with attribution.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>4. Third-Party Services & Advertisements</h2>
            <p>
              GenMath integrates third-party services including Firebase Authentication/Firestore, KaTeX rendering, AI inference APIs, and Google AdSense advertisements. Your interactions with external sites or advertisers are governed by their respective terms and privacy policies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className={`font-display text-xl font-bold ${headingClass}`}>5. Limitation of Liability</h2>
            <p>
              The service is provided on an “as is” and “as available” basis without warranties of any kind. To the maximum extent permitted by law, GenMath shall not be liable for any direct, indirect, incidental, or consequential damages resulting from reliance on calculations or temporary unavailability.
            </p>
          </section>
        </div>
      )}
    </article>
  );
};
