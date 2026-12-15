const fs = require('node:fs');
const path = require('node:path');
const { isIP } = require('node:net');

if (process.env.EAS_BUILD_PROFILE !== 'production') {
  console.log('Skipping production release checks for this EAS profile.');
  process.exit(0);
}

const configPath = path.resolve(__dirname, '../app.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8')).expo;
const issues = [];

function isPrivateAddress(hostname) {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const version = isIP(host);

  if (version === 4) {
    const [first, second] = host.split('.').map(Number);
    return first === 0 || first === 10 || first === 127 ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168);
  }

  if (version === 6) {
    return host === '::1' || host.startsWith('fc') || host.startsWith('fd') || /^fe[89ab]/.test(host);
  }

  return host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local');
}

const apiUrlValue = process.env.EXPO_PUBLIC_API_URL?.trim();
if (!apiUrlValue) {
  issues.push('Set EXPO_PUBLIC_API_URL in the EAS production environment.');
} else {
  try {
    const apiUrl = new URL(apiUrlValue);
    if (apiUrl.protocol !== 'https:') issues.push('EXPO_PUBLIC_API_URL must use HTTPS.');
    if (isPrivateAddress(apiUrl.hostname)) issues.push('EXPO_PUBLIC_API_URL must use a publicly reachable host.');
    if (/seu-dominio|example\.(com|org|net)|\.example$|\.invalid$/i.test(apiUrl.hostname)) {
      issues.push('Replace the example API host with the real production host.');
    }
    if (apiUrl.username || apiUrl.password) issues.push('Do not include credentials in EXPO_PUBLIC_API_URL.');
  } catch {
    issues.push('EXPO_PUBLIC_API_URL must be a valid absolute URL.');
  }
}

const privacyUrlValue = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL?.trim();
if (!privacyUrlValue) {
  issues.push('Set EXPO_PUBLIC_PRIVACY_POLICY_URL to the public privacy policy in the EAS production environment.');
} else {
  try {
    const privacyUrl = new URL(privacyUrlValue);
    if (privacyUrl.protocol !== 'https:') issues.push('EXPO_PUBLIC_PRIVACY_POLICY_URL must use HTTPS.');
    if (isPrivateAddress(privacyUrl.hostname)) issues.push('EXPO_PUBLIC_PRIVACY_POLICY_URL must use a publicly reachable host.');
    if (/seu-dominio|example\.(com|org|net)|\.example$|\.invalid$/i.test(privacyUrl.hostname)) {
      issues.push('Replace the example privacy policy host with the real public URL.');
    }
  } catch {
    issues.push('EXPO_PUBLIC_PRIVACY_POLICY_URL must be a valid absolute URL.');
  }
}

if (process.env.HYDRATES_STORE_IDS_CONFIRMED !== 'true') {
  issues.push('After confirming the app identifiers are available in both stores, set HYDRATES_STORE_IDS_CONFIRMED=true.');
}

if (!config.ios?.bundleIdentifier || !/^[A-Za-z0-9][A-Za-z0-9-]*(?:\.[A-Za-z0-9][A-Za-z0-9-]*)+$/.test(config.ios.bundleIdentifier)) {
  issues.push('Set a valid ios.bundleIdentifier in mobile/app.json.');
}
if (!config.android?.package || !/^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/.test(config.android.package)) {
  issues.push('Set a valid android.package in mobile/app.json.');
}

if (!config.owner || !config.extra?.eas?.projectId) {
  issues.push('Link this app to an EAS project before creating a production build.');
}

if (issues.length > 0) {
  console.error('Hydrates production build blocked:');
  for (const issue of issues) console.error(`- ${issue}`);
  process.exit(1);
}

console.log('Hydrates production release configuration is ready.');
