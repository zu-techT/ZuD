const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { Upload } = require('@aws-sdk/lib-storage');
const axios = require('axios'); // assuming axios is installed in backend

/**
 * Handles uploading local files to the active cloud storage provider.
 * Returns the final URL of the uploaded file.
 */
async function uploadToCloud(localFilePath, urlPrefix, filename, storageConfig) {
  const activeProvider = storageConfig.activeProvider || 'local';

  // If local, just return the constructed local URL path
  if (activeProvider === 'local') {
    return `${urlPrefix}/${filename}`;
  }

  const fileStream = fs.createReadStream(localFilePath);
  // Remove leading slash from urlPrefix if present, to build a clean object key
  const cleanPrefix = urlPrefix.startsWith('/') ? urlPrefix.substring(1) : urlPrefix;
  const objectKey = `${cleanPrefix}/${filename}`;

  // Bunny.net
  if (activeProvider === 'bunny') {
    const config = storageConfig.bunny;
    if (!config || !config.storageZoneName || !config.apiKey) {
      throw new Error('Bunny.net configuration is incomplete.');
    }

    const region = config.region || '';
    let host = 'storage.bunnycdn.com';
    if (region && region.toLowerCase() !== 'de') {
      host = `${region.toLowerCase()}.storage.bunnycdn.com`;
    }

    const uploadUrl = `https://${host}/${config.storageZoneName}/${objectKey}`;
    
    try {
      await axios.put(uploadUrl, fileStream, {
        headers: {
          'AccessKey': config.apiKey,
          'Content-Type': 'application/octet-stream', // Can be refined based on ext
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });

      // Construct final URL
      let pullZone = config.pullZoneUrl || '';
      if (pullZone) {
        if (!/^https?:\/\//i.test(pullZone)) pullZone = `https://${pullZone}`;
        if (!pullZone.endsWith('/')) pullZone += '/';
        return `${pullZone}${objectKey}`;
      } else {
        // Fallback if no pull zone
        return `https://${host}/${config.storageZoneName}/${objectKey}`;
      }
    } catch (err) {
      throw new Error(`Bunny.net Upload Error: ${err.message}`);
    }
  }

  // S3-compatible providers (AWS, DigitalOcean Spaces, Backblaze B2, GCS)
  let config = {};
  if (activeProvider === 's3') config = storageConfig.s3;
  if (activeProvider === 'digitalocean') config = storageConfig.digitalocean;
  if (activeProvider === 'b2') config = { ...storageConfig.b2, accessKeyId: storageConfig.b2.keyId, secretAccessKey: storageConfig.b2.applicationKey };
  if (activeProvider === 'gcs') {
    // Basic S3 interoperability for GCS
    config = { ...storageConfig.gcs, accessKeyId: storageConfig.gcs.clientEmail, secretAccessKey: storageConfig.gcs.privateKey, endpoint: 'https://storage.googleapis.com' };
  }

  if (!config || !config.bucket || !config.accessKeyId || !config.secretAccessKey) {
    throw new Error(`Configuration for ${activeProvider} is missing or incomplete.`);
  }

  const s3Config = {
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    region: config.region || 'us-east-1',
  };

  if (config.endpoint) {
    s3Config.endpoint = config.endpoint.startsWith('http') ? config.endpoint : `https://${config.endpoint}`;
    s3Config.forcePathStyle = true; // Required for DO Spaces, B2 sometimes
  }

  const s3 = new S3Client(s3Config);

  try {
    const upload = new Upload({
      client: s3,
      params: {
        Bucket: config.bucket,
        Key: objectKey,
        Body: fileStream,
        ACL: 'public-read', // Might need to be adjusted based on bucket policy
      },
    });

    await upload.done();

    // Construct public URL
    if (activeProvider === 'digitalocean') {
      const endpointParts = (config.endpoint || '').replace(/^https?:\/\//, '');
      return `https://${config.bucket}.${endpointParts}/${objectKey}`;
    } else if (activeProvider === 's3') {
      return `https://${config.bucket}.s3.${s3Config.region}.amazonaws.com/${objectKey}`;
    } else {
      // General fallback
      const endpoint = s3Config.endpoint || `https://s3.${s3Config.region}.amazonaws.com`;
      return `${endpoint}/${config.bucket}/${objectKey}`;
    }
  } catch (err) {
    throw new Error(`${activeProvider.toUpperCase()} Upload Error: ${err.message}`);
  }
}

/**
 * Tests connection to a specific cloud provider by uploading and deleting a tiny file.
 */
async function testConnection(activeProvider, storageConfig) {
  if (activeProvider === 'local') return { success: true, message: 'Local storage is always active' };
  
  const testContent = 'Dramora Connection Test';
  const objectKey = `dramora-test-${Date.now()}.txt`;

  if (activeProvider === 'bunny') {
    const config = storageConfig.bunny;
    if (!config || !config.storageZoneName || !config.apiKey) throw new Error('Incomplete Bunny.net config');
    
    const region = config.region || '';
    let host = 'storage.bunnycdn.com';
    if (region && region.toLowerCase() !== 'de') host = `${region.toLowerCase()}.storage.bunnycdn.com`;
    const uploadUrl = `https://${host}/${config.storageZoneName}/${objectKey}`;

    try {
      await axios.put(uploadUrl, testContent, { headers: { 'AccessKey': config.apiKey, 'Content-Type': 'text/plain' } });
      await axios.delete(uploadUrl, { headers: { 'AccessKey': config.apiKey } });
      return { success: true, message: 'Bunny.net connection successful! Read/Write verified.' };
    } catch (err) {
      throw new Error(`Bunny.net Error: ${err.response?.status} - ${err.response?.statusText || err.message}`);
    }
  }

  // S3 Compatible
  let config = {};
  if (activeProvider === 's3') config = storageConfig.s3;
  if (activeProvider === 'digitalocean') config = storageConfig.digitalocean;
  if (activeProvider === 'b2') config = { ...storageConfig.b2, accessKeyId: storageConfig.b2.keyId, secretAccessKey: storageConfig.b2.applicationKey };
  if (activeProvider === 'gcs') config = { ...storageConfig.gcs, accessKeyId: storageConfig.gcs.clientEmail, secretAccessKey: storageConfig.gcs.privateKey, endpoint: 'https://storage.googleapis.com' };

  if (!config || !config.bucket || !config.accessKeyId || !config.secretAccessKey) {
    throw new Error(`Incomplete ${activeProvider} config`);
  }

  const s3Config = {
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    region: config.region || 'us-east-1',
  };

  if (config.endpoint) {
    s3Config.endpoint = config.endpoint.startsWith('http') ? config.endpoint : `https://${config.endpoint}`;
    s3Config.forcePathStyle = true;
  }

  const s3 = new S3Client(s3Config);

  try {
    await s3.send(new PutObjectCommand({
      Bucket: config.bucket,
      Key: objectKey,
      Body: testContent,
      ContentType: 'text/plain'
    }));
    await s3.send(new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: objectKey
    }));
    return { success: true, message: `${activeProvider.toUpperCase()} connection successful! Read/Write verified.` };
  } catch (err) {
    throw new Error(`${activeProvider.toUpperCase()} Error: ${err.message}`);
  }
}

module.exports = { uploadToCloud, testConnection };
