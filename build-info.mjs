// Builds the site for GitHub Pages into _site/: stamps the build details into index.html (shown in
// Settings › About this version) and writes version.json (read by "Check for updates").
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const git = (format) => { try { return execFileSync('git', ['log', '-1', `--format=${format}`], { encoding: 'utf8' }).trim(); } catch { return ''; } };
const env = process.env;
const html = fs.readFileSync('index.html', 'utf8');
const version = (html.match(/const APP_VERSION = '([^']+)'/) || [])[1];
if (!version) throw new Error("APP_VERSION not found in index.html");

const info = {
  version,
  commit: env.BUILD_COMMIT || git('%H') || 'dev',
  commitMessage: git('%s'),
  commitAuthor: git('%an'),
  committedAt: git('%cI'),
  deployedAt: new Date().toISOString(),
  deployedBy: env.BUILD_DEPLOYED_BY || 'local build',
  repoUrl: env.BUILD_REPO_URL || '',
  runUrl: env.BUILD_RUN_URL || '',
};

const TOKEN = '/*BUILD_INFO*/null';
if (!html.includes(TOKEN)) throw new Error('BUILD_INFO placeholder not found in index.html');
const sw = fs.readFileSync('sw.js', 'utf8');
if (!/const CACHE = '[^']+';/.test(sw)) throw new Error('CACHE name not found in sw.js');

fs.rmSync('_site', { recursive: true, force: true });
fs.mkdirSync('_site');
for (const f of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) fs.copyFileSync(f, `_site/${f}`);
fs.writeFileSync('_site/index.html', html.replace(TOKEN, JSON.stringify(info).replace(/</g, '\\u003c')));
fs.writeFileSync('_site/sw.js', sw.replace(/const CACHE = '[^']+';/, `const CACHE = 'photos-${info.commit.slice(0, 7)}';`));
fs.writeFileSync('_site/version.json', `${JSON.stringify(info, null, 2)}\n`);
console.log(info);
