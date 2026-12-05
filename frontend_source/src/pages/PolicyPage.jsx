import React, { useEffect } from 'react';
import { useLocation, useParams, Link } from 'react-router-dom';
import { ShieldCheck, FileText, AlertCircle, ArrowLeft, Mail } from 'lucide-react';

export default function PolicyPage({ settings }) {
  const location = useLocation();
  const { slug } = useParams();
  const siteName = settings?.siteName || 'Dramora';
  const email = settings?.contactEmail || 'support@dramora.stream';

  const pathParts = location.pathname.split('/').filter(Boolean);
  const currentSlug = slug || (location.pathname.includes('privacy') ? 'privacy' : location.pathname.includes('dmca') ? 'dmca' : location.pathname.includes('terms') ? 'terms' : pathParts[pathParts.length - 1]);

  const customPage = settings?.customPages?.find(
    (p) =>
      p.slug === currentSlug ||
      (currentSlug === 'privacy' && (p.slug === 'privacy' || p.slug === 'privacy-policy')) ||
      (currentSlug === 'terms' && (p.slug === 'terms' || p.slug === 'terms-of-service'))
  );

  const isPrivacy = currentSlug === 'privacy' || location.pathname.includes('privacy');
  const isDmca = currentSlug === 'dmca' || location.pathname.includes('dmca');
  const isTerms = (currentSlug === 'terms' || location.pathname.includes('terms')) && !isPrivacy && !isDmca;

  const pageTitle = customPage?.title || (isPrivacy ? 'Privacy Policy' : isDmca ? 'DMCA Copyright Disclaimer' : isTerms ? 'Terms of Service' : 'Platform Policy');

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${pageTitle} - ${siteName}`;
  }, [location.pathname, siteName, pageTitle]);

  return (
    <div className="min-h-screen bg-cine-dark text-white pt-28 pb-24 px-4 sm:px-8 md:px-14">
      <div className="max-w-4xl mx-auto space-y-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-cine-muted hover:text-white transition-colors bg-white/5 border border-cine-border px-4 py-2 rounded-xl"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>

        {/* Header Badge */}
        <div className="border-b border-cine-border pb-6 space-y-2">
          <div className="inline-flex items-center gap-2 bg-cine-red/15 border border-cine-red/40 px-3 py-1 rounded-full text-xs font-bold text-cine-accent uppercase tracking-wider">
            {isPrivacy ? <ShieldCheck className="w-3.5 h-3.5 text-cine-accent" /> : <FileText className="w-3.5 h-3.5 text-cine-accent" />}
            <span>{isPrivacy ? 'User Data & Privacy' : isDmca ? 'Copyright Protection' : isTerms ? 'Legal Agreement' : 'Platform Information'}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            {pageTitle}
          </h1>
          <p className="text-xs text-cine-muted">Last updated: September 2026 • Official Platform Guidelines</p>
        </div>

        {/* Content Box */}
        <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 sm:p-10 shadow-2xl space-y-6 text-sm text-slate-300 leading-relaxed">
          {customPage?.content ? (
            <div className="space-y-4 whitespace-pre-line text-slate-300">
              {customPage.content.split('\n\n').map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          ) : (
            <>
              {isPrivacy && (
                <>
                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">1. Information We Collect</h2>
                    <p>
                      At {siteName}, we take your privacy seriously. When you register for an account, subscribe to a VIP membership, or interact with our mobile app, we collect personal information such as your name, email address, and viewing preferences.
                    </p>
                  </section>

                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">2. How We Use Your Data</h2>
                    <p>
                      We utilize your information to deliver seamless 4K video playback, manage subscriptions, customize recommendations, and ensure account security against unauthorized access.
                    </p>
                  </section>

                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">3. Third-Party Services & Ad Networks</h2>
                    <p>
                      Our platform may incorporate Google AdMob advertising, Stripe payment gateways, and PayPal processing. These services comply with strict international privacy regulations including GDPR and CCPA.
                    </p>
                  </section>

                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">4. Data Protection & Security</h2>
                    <p>
                      All authentication tokens, passwords, and sensitive transmissions are protected with industry-standard bcrypt encryption and 256-bit SSL encryption protocols.
                    </p>
                  </section>
                </>
              )}

              {isTerms && (
                <>
                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">1. Acceptance of Terms</h2>
                    <p>
                      By accessing or utilizing {siteName} (including our web platform, mobile applications, and Android TV client), you agree to be bound by these Terms of Service.
                    </p>
                  </section>

                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">2. VIP Subscriptions & Billing</h2>
                    <p>
                      VIP subscription plans provide ad-free 4K ultra-high definition streaming and multi-device access. Subscriptions renew automatically at the selected interval unless cancelled prior to renewal.
                    </p>
                  </section>

                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">3. User Conduct & Account Security</h2>
                    <p>
                      Users agree not to scrape, download without permission, or redistribute platform media. Any attempt to bypass DRM, copy protection, or hotlink streams is strictly prohibited.
                    </p>
                  </section>
                </>
              )}

              {isDmca && (
                <>
                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">Digital Millennium Copyright Act (DMCA) Notice</h2>
                    <p>
                      {siteName} respects the intellectual property rights of content creators. Our platform functions as an interactive catalog and media management platform. We do not host copyrighted files on our origin servers. All media streams are embedded or linked from authorized third-party cloud storage and CDN providers.
                    </p>
                  </section>

                  <section className="space-y-3">
                    <h2 className="text-lg font-bold text-white">Filing a Takedown Request</h2>
                    <p>
                      If you are a copyright owner or authorized representative and believe content infringes your rights, please submit a formal notification containing:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-cine-muted">
                      <li>Identification of the copyrighted work claimed to have been infringed.</li>
                      <li>URL or link to the specific title on {siteName}.</li>
                      <li>Your physical or electronic signature along with contact information.</li>
                    </ul>
                  </section>
                </>
              )}

              {!isPrivacy && !isTerms && !isDmca && (
                <p className="text-cine-muted">This page is currently being updated. Please check back shortly.</p>
              )}
            </>
          )}

          <div className="pt-6 border-t border-cine-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cine-muted">
            <span>Questions about our legal policies?</span>
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-xl border border-cine-border transition-colors font-bold"
            >
              <Mail className="w-3.5 h-3.5 text-cine-red" /> Contact {email}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
