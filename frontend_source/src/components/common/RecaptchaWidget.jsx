import React, { useEffect, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function RecaptchaWidget({
  siteKey,
  version = 'v2',
  onVerify = () => {},
  onExpire = () => {},
  action = 'submit',
  className = '',
}) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  useEffect(() => {
    if (!siteKey || !siteKey.trim()) return;

    const scriptId = 'google-recaptcha-script';
    let script = document.getElementById(scriptId);

    const initRecaptcha = () => {
      if (!window.grecaptcha) return;

      window.grecaptcha.ready(() => {
        if (version === 'v3') {
          window.grecaptcha.execute(siteKey.trim(), { action }).then((token) => {
            if (token) onVerify(token);
          }).catch((err) => console.error('reCAPTCHA v3 execution error:', err));
        } else {
          // v2 Checkbox
          if (containerRef.current && widgetIdRef.current === null) {
            try {
              widgetIdRef.current = window.grecaptcha.render(containerRef.current, {
                sitekey: siteKey.trim(),
                theme: 'dark',
                callback: (token) => {
                  if (token) onVerify(token);
                },
                'expired-callback': () => {
                  onExpire();
                },
              });
            } catch (err) {
              // Ignore if already rendered
            }
          }
        }
      });
    };

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = version === 'v3'
        ? `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey.trim())}`
        : 'https://www.google.com/recaptcha/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        initRecaptcha();
      };
      document.head.appendChild(script);
    } else {
      if (window.grecaptcha && window.grecaptcha.ready) {
        initRecaptcha();
      } else {
        script.addEventListener('load', initRecaptcha);
      }
    }

    return () => {
      // Cleanup if needed
    };
  }, [siteKey, version, action]);

  if (!siteKey || !siteKey.trim()) return null;

  if (version === 'v3') {
    return (
      <div className={`flex items-center gap-1.5 text-[11px] text-cine-muted justify-center py-1 ${className}`}>
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span>Protected by Google reCAPTCHA v3</span>
      </div>
    );
  }

  return (
    <div className={`flex justify-center my-3 ${className}`}>
      <div ref={containerRef} className="recaptcha-box" />
    </div>
  );
}
