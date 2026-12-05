const https = require('https');
const querystring = require('querystring');
const Settings = require('../models/Settings');

let cachedSettings = null;
let lastSettingsFetch = 0;

async function getRecaptchaSettings() {
  const now = Date.now();
  if (cachedSettings && now - lastSettingsFetch < 15000) {
    return cachedSettings;
  }
  try {
    cachedSettings = await Settings.findOne();
    lastSettingsFetch = now;
  } catch (err) {
    console.error('Error fetching recaptcha settings:', err);
  }
  return cachedSettings || {};
}

/**
 * Verifies a Google reCAPTCHA token against Google API
 * @param {string} token - reCAPTCHA response token from client
 * @param {string} remoteIp - Client IP address
 * @param {'login'|'register'|'contact'} page - Target page/action
 */
async function verifyRecaptcha(token, remoteIp = '', page = 'login') {
  try {
    const settings = await getRecaptchaSettings();
    const recaptcha = settings.recaptcha || {};

    // If reCAPTCHA plugin is disabled, allow immediately
    if (recaptcha.enabled !== true) {
      return { success: true };
    }

    // Check if this specific page requires reCAPTCHA
    if (page === 'login' && recaptcha.showOnLogin === false) {
      return { success: true };
    }
    if (page === 'register' && recaptcha.showOnRegister === false) {
      return { success: true };
    }
    if (page === 'contact' && recaptcha.showOnContact === false) {
      return { success: true };
    }
    if ((page === 'forgot' || page === 'forgotpassword') && recaptcha.showOnForgotPassword === false) {
      return { success: true };
    }

    // If enabled but no secretKey is configured yet, fail-open to avoid admin lockouts
    if (!recaptcha.secretKey || !recaptcha.secretKey.trim()) {
      return { success: true };
    }

    if (!token || typeof token !== 'string' || !token.trim()) {
      return {
        success: false,
        message: 'Security verification required: please complete the reCAPTCHA.',
      };
    }

    const postData = querystring.stringify({
      secret: recaptcha.secretKey.trim(),
      response: token.trim(),
      remoteip: remoteIp,
    });

    const googleRes = await new Promise((resolve, reject) => {
      const req = https.request(
        'https://www.google.com/recaptcha/api/siteverify',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Content-Length': Buffer.byteLength(postData),
          },
          timeout: 5000,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            try {
              resolve(JSON.parse(data));
            } catch (parseErr) {
              resolve({ success: false, error: 'JSON parse error' });
            }
          });
        }
      );

      req.on('error', (err) => reject(err));
      req.on('timeout', () => {
        req.destroy();
        resolve({ success: true, timeout: true }); // Fail-open on Google timeout
      });

      req.write(postData);
      req.end();
    });

    if (googleRes.success) {
      // If version is v3, verify score threshold
      if (recaptcha.version === 'v3' && typeof googleRes.score === 'number') {
        if (googleRes.score < 0.4) {
          return {
            success: false,
            message: 'Suspicious activity detected by reCAPTCHA security. Please try again.',
          };
        }
      }
      return { success: true, score: googleRes.score };
    } else {
      return {
        success: false,
        message: 'Verification failed. Please complete the reCAPTCHA and try again.',
      };
    }
  } catch (err) {
    console.error('reCAPTCHA verification service error:', err);
    // Fail-open on unexpected network or DNS error
    return { success: true };
  }
}

module.exports = {
  verifyRecaptcha,
  getRecaptchaSettings,
};
