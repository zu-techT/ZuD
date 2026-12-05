const Settings = require('../models/Settings');

/**
 * Send Push Notification to all subscribed users via OneSignal REST API
 * @param {Object} options - { title, message, url, imageUrl, data }
 */
async function sendPushNotification({ title, message, url, imageUrl, data = {} }) {
  try {
    const settings = await Settings.findOne();
    const appId = settings?.oneSignalAppId || process.env.ONESIGNAL_APP_ID;
    const apiKey = settings?.oneSignalRestApiKey || process.env.ONESIGNAL_REST_API_KEY;

    if (!appId || !apiKey) {
      return {
        success: false,
        message: 'OneSignal App ID and REST API Key are not configured in Admin Settings.',
      };
    }

    const payload = {
      app_id: appId,
      included_segments: ['Subscribed Users', 'All'],
      headings: { en: title || 'Dramora Update' },
      contents: { en: message || 'New movies and TV series are now available!' },
      ...(url && { url }),
      ...(imageUrl && {
        big_picture: imageUrl,
        chrome_web_image: imageUrl,
        ios_attachments: { img1: imageUrl },
      }),
      data: {
        ...data,
        sender: 'Dramora CMS',
        timestamp: new Date().toISOString(),
      },
    };

    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${apiKey.trim()}`,
      },
      body: JSON.stringify(payload),
    });

    const resData = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: resData.errors ? resData.errors.join(', ') : 'OneSignal API error',
        data: resData,
      };
    }

    return {
      success: true,
      recipients: resData.recipients || 0,
      notificationId: resData.id,
      message: `Notification sent successfully to ${resData.recipients || 'all'} devices`,
    };
  } catch (error) {
    console.error('OneSignal Push Error:', error);
    return {
      success: false,
      message: error.message || 'Failed to dispatch push notification.',
    };
  }
}

module.exports = {
  sendPushNotification,
};
