import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');
const appDir = path.join(androidDir, 'app');
const resDir = path.join(appDir, 'src', 'main', 'res');

if (!fs.existsSync(appDir)) {
  console.error('Android project folder not found. Run `npx cap add android` first.');
  process.exit(1);
}

// 1. Copy all Java files (MainActivity + Auto-Silent Scheduler & Boot Receivers)
const targetJavaDir = path.join(
  appDir,
  'src',
  'main',
  'java',
  'com',
  'khanqahdarulfalah',
  'app'
);
fs.mkdirSync(targetJavaDir, { recursive: true });

for (const javaFile of [
  'MainActivity.java',
  'PrayerSilentScheduler.java',
  'PrayerSilentReceiver.java',
  'PrayerSilentService.java',
  'PrayerEndJobService.java',
  'BootReceiver.java',
  'KhanqahNotificationHelper.java',
  'UpdateCheckReceiver.java',
]) {
  const srcPath = path.join(rootDir, 'android-template', javaFile);
  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, path.join(targetJavaDir, javaFile));
    console.log(`✓ Installed ${javaFile}`);
  }
}

// 2. Patch AndroidManifest.xml with permissions, cleartext traffic & PrayerSilent receivers/service
const manifestPath = path.join(appDir, 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  const requiredPermissions = [
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.ACCESS_NOTIFICATION_POLICY',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    'android.permission.REQUEST_INSTALL_PACKAGES',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.USE_EXACT_ALARM',
    'android.permission.VIBRATE',
    'android.permission.WAKE_LOCK',
  ];

  const missingPerms = requiredPermissions.filter((perm) => !manifest.includes(perm));
  if (missingPerms.length > 0) {
    const permTags = missingPerms
      .map((perm) => `    <uses-permission android:name="${perm}" />`)
      .join('\n');
    manifest = manifest.replace(
      '<uses-permission android:name="android.permission.INTERNET" />',
      `<uses-permission android:name="android.permission.INTERNET" />\n${permTags}`
    );
  }

  if (!manifest.includes('android:usesCleartextTraffic')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:usesCleartextTraffic="true"'
    );
  }

  if (!manifest.includes('androidx.core.content.FileProvider')) {
    manifest = manifest.replace(
      '</application>',
      `\n        <provider\n            android:name="androidx.core.content.FileProvider"\n            android:authorities="\${applicationId}.fileprovider"\n            android:exported="false"\n            android:grantUriPermissions="true">\n            <meta-data\n                android:name="android.support.FILE_PROVIDER_PATHS"\n                android:resource="@xml/file_paths" />\n        </provider>\n    </application>`
    );
  }

  if (!manifest.includes('PrayerSilentReceiver')) {
    const receiversXml = `
        <service
            android:name=".PrayerSilentService"
            android:enabled="true"
            android:exported="false"
            android:stopWithTask="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="prayer_auto_silent_timer" />
        </service>

        <service
            android:name=".PrayerEndJobService"
            android:permission="android.permission.BIND_JOB_SERVICE"
            android:exported="false" />

        <receiver
            android:name=".PrayerSilentReceiver"
            android:enabled="true"
            android:exported="false" />

        <receiver
            android:name=".UpdateCheckReceiver"
            android:enabled="true"
            android:exported="false" />

        <receiver
            android:name=".BootReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.QUICKBOOT_POWERON" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
        </receiver>
    </application>`;
    manifest = manifest.replace('</application>', receiversXml);
  } else {
    if (!manifest.includes('UpdateCheckReceiver')) {
      manifest = manifest.replace(
        '</application>',
        `\n        <receiver\n            android:name=".UpdateCheckReceiver"\n            android:enabled="true"\n            android:exported="false" />\n    </application>`
      );
    }
    if (!manifest.includes('PrayerSilentService')) {
      manifest = manifest.replace(
        '</application>',
        `\n        <service\n            android:name=".PrayerSilentService"\n            android:enabled="true"\n            android:exported="false"\n            android:stopWithTask="false"\n            android:foregroundServiceType="specialUse">\n            <property\n                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"\n                android:value="prayer_auto_silent_timer" />\n        </service>\n    </application>`
      );
    }
    if (!manifest.includes('PrayerEndJobService')) {
      manifest = manifest.replace(
        '</application>',
        `\n        <service\n            android:name=".PrayerEndJobService"\n            android:permission="android.permission.BIND_JOB_SERVICE"\n            android:exported="false" />\n    </application>`
      );
    }
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('✓ Updated AndroidManifest.xml with DND, Foreground Service, Exact Alarm, Package Installer & Boot receivers');
}

// 2b. Ensure res/xml/file_paths.xml supports cache-path & files-path for in-app APK updates
const xmlDir = path.join(resDir, 'xml');
fs.mkdirSync(xmlDir, { recursive: true });
fs.writeFileSync(
  path.join(xmlDir, 'file_paths.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <cache-path name="cache" path="." />
    <files-path name="internal_files" path="." />
    <external-cache-path name="external_cache_files" path="." />
    <external-files-path name="external_file_path" path="." />
    <external-path name="external_files" path="." />
</paths>
`,
  'utf8'
);

// 2c. Patch android/app/build.gradle versionCode & versionName for Play-Store-style version comparison
const gradlePath = path.join(appDir, 'build.gradle');
if (fs.existsSync(gradlePath)) {
  const versionCode = Number(process.env.KDF_VERSION_CODE || 101);
  const versionName = (process.env.KDF_VERSION_NAME || '1.0.1').trim();
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle
    .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
    .replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);
  fs.writeFileSync(gradlePath, gradle, 'utf8');
  console.log(`✓ Set Android versionCode=${versionCode}, versionName=${versionName}`);
}

// 3. Configure Live Over-The-Air (OTA) GitHub Pages & In-App APK Update URLs
const liveWebUrl = (
  process.env.KDF_LIVE_WEB_URL || 'https://naqshbandia.github.io/-/'
).trim();
const apkVersionJsonUrl = (
  process.env.KDF_APK_VERSION_JSON_URL ||
  'https://github.com/naqshbandia/-/releases/download/apk-latest/apk-version.json'
).trim();
const apkDownloadUrl = (
  process.env.KDF_APK_DOWNLOAD_URL ||
  'https://github.com/naqshbandia/-/releases/download/apk-latest/Khanqah-Darul-Falah.apk'
).trim();
const escapeXml = (str) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const valuesDir = path.join(resDir, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(
  path.join(valuesDir, 'kdf_ota.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="kdf_live_web_url" translatable="false">${escapeXml(liveWebUrl)}</string>
    <string name="kdf_apk_version_json_url" translatable="false">${escapeXml(apkVersionJsonUrl)}</string>
    <string name="kdf_apk_download_url" translatable="false">${escapeXml(apkDownloadUrl)}</string>
</resources>
`,
  'utf8'
);
console.log(`✓ Configured Live OTA Web URL: ${liveWebUrl}`);
console.log(`✓ Configured In-App APK Update JSON URL: ${apkVersionJsonUrl}`);

// 3b. Install crisp monochrome Android status-bar notification icon (required for Android 8-15 smallIcon)
const drawableDir = path.join(resDir, 'drawable');
fs.mkdirSync(drawableDir, { recursive: true });
fs.writeFileSync(
  path.join(drawableDir, 'ic_stat_khanqah.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24"
    android:tint="#FFFFFF">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M12,2C9.8,4.1 7,6.2 7,9.5V12H5v8h5v-4.5c0,-1.1 0.9,-2 2,-2s2,0.9 2,2V20h5v-8h-2V9.5C17,6.2 14.2,4.1 12,2zM12,4.7c1.4,1.3 3,2.8 3,4.8V12H9V9.5C9,7.5 10.6,6 12,4.7zM4,21h16v1.5H4z" />
</vector>
`,
  'utf8'
);
console.log('✓ Installed monochrome notification status-bar icon (ic_stat_khanqah.xml)');

// 4. Build bright, vivid, zoomed & larger Adaptive + Legacy Launcher Icons
const icon512 = path.join(rootDir, 'public', 'kdf-icon-512-v4.png');
const icon192 = path.join(rootDir, 'public', 'kdf-icon-192-v4.png');
const sourceIcon = fs.existsSync(icon512) ? icon512 : icon192;

if (fs.existsSync(sourceIcon)) {
  fs.writeFileSync(
    path.join(valuesDir, 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#06542E</color>
</resources>
`,
    'utf8'
  );

  // Adaptive icon XMLs (Android 8+) so launchers render the emblem BIG & bright instead of shrinking into a tiny circle
  const anydpiDir = path.join(resDir, 'mipmap-anydpi-v26');
  fs.mkdirSync(anydpiDir, { recursive: true });
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

  let hasConvert = false;
  try {
    execSync('which convert', { stdio: 'ignore' });
    hasConvert = true;
  } catch {
    hasConvert = false;
  }

  // Pre-enhance source image: brighten, boost contrast & golden vibrancy, sharpen, and crop out dark outer border
  const enhancedMaster = path.join(rootDir, 'android', 'kdf-icon-vivid.png');
  if (hasConvert) {
    execSync(
      `convert "${sourceIcon}" -gravity center -crop 88%x88%+0+0 +repage -modulate 118,130,100 -level 2%,95% -sharpen 0x1.5 -resize 512x512! "${enhancedMaster}"`
    );
  } else {
    fs.copyFileSync(sourceIcon, enhancedMaster);
  }

  // Legacy densities (48..192) & Adaptive foreground densities (108..432)
  const densities = [
    ['mipmap-mdpi', 48, 108],
    ['mipmap-hdpi', 72, 162],
    ['mipmap-xhdpi', 96, 216],
    ['mipmap-xxhdpi', 144, 324],
    ['mipmap-xxxhdpi', 192, 432],
  ];

  for (const [folder, legacySize, fgCanvasSize] of densities) {
    const outFolder = path.join(resDir, folder);
    fs.mkdirSync(outFolder, { recursive: true });

    for (const fileName of ['ic_launcher.png', 'ic_launcher_round.png']) {
      const destFile = path.join(outFolder, fileName);
      if (hasConvert) {
        execSync(`convert "${enhancedMaster}" -resize ${legacySize}x${legacySize}! "${destFile}"`);
      } else {
        fs.copyFileSync(enhancedMaster, destFile);
      }
    }

    // Place enhanced emblem cleanly at 72% of adaptive 108dp canvas (~78dp) so it fills the launcher mask boldly
    const fgFile = path.join(outFolder, 'ic_launcher_foreground.png');
    if (hasConvert) {
      const innerSize = Math.round(fgCanvasSize * 0.72);
      execSync(
        `convert "${enhancedMaster}" -resize ${innerSize}x${innerSize}! -gravity center -background none -extent ${fgCanvasSize}x${fgCanvasSize} "${fgFile}"`
      );
    } else {
      fs.copyFileSync(enhancedMaster, fgFile);
    }
  }

  if (fs.existsSync(enhancedMaster)) {
    fs.unlinkSync(enhancedMaster);
  }
  console.log('✓ Applied brighter, sharper, larger Adaptive + Legacy Khanqah Darul Falah icons');
}
