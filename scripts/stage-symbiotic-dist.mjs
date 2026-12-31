#!/usr/bin/env node
/**
 * Stage rendered Next.js static HTML (.next/server/app) alongside robots.txt,
 * sitemap.xml, the IndexNow key file, and /data/page-facts.json so
 * scripts/aeo-geo-lint.mjs can audit the exact unmodified Next.js HTML output.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEXNOW_KEY = 'd390aee0a606d453b3585684871efd3e';
const CANONICAL_ORIGIN = 'https://www.repair-or-replace.net';
const DOMAIN_ID = 'dom_repairorreplace';

function copyHtmlRecursive(srcDir, dstDir) {
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith('_') || entry.name.endsWith('.segments')) continue;
      copyHtmlRecursive(srcPath, dstPath);
    } else if (entry.isFile() && entry.name.endsWith('.html') && !entry.name.startsWith('_')) {
      fs.mkdirSync(path.dirname(dstPath), { recursive: true });
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  let outDir = path.join(ROOT, '.symbiotic-dist');
  let writeFacts = false;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--out-dir' && args[i + 1]) outDir = path.resolve(ROOT, args[++i]);
    else if (args[i] === '--write-facts') writeFacts = true;
  }

  const nextAppDir = path.join(ROOT, '.next', 'server', 'app');
  if (!fs.existsSync(nextAppDir)) {
    throw new Error('Missing .next/server/app — run `npm run build` first.');
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  copyHtmlRecursive(nextAppDir, outDir);

  const robotsBody = path.join(nextAppDir, 'robots.txt.body');
  if (fs.existsSync(robotsBody)) {
    fs.copyFileSync(robotsBody, path.join(outDir, 'robots.txt'));
  }
  const sitemapBody = path.join(nextAppDir, 'sitemap.xml.body');
  if (fs.existsSync(sitemapBody)) {
    fs.copyFileSync(sitemapBody, path.join(outDir, 'sitemap.xml'));
  }
  const keySrc = path.join(ROOT, 'public', `${INDEXNOW_KEY}.txt`);
  if (fs.existsSync(keySrc)) {
    fs.copyFileSync(keySrc, path.join(outDir, `${INDEXNOW_KEY}.txt`));
  }

  const publicFactsPath = path.join(ROOT, 'public', 'data', 'page-facts.json');
  if (writeFacts || !fs.existsSync(publicFactsPath)) {
    const tmpGen = fs.mkdtempSync(path.join(os.tmpdir(), 'symbiotic-facts-'));
    try {
      fs.cpSync(outDir, tmpGen, { recursive: true });
      execFileSync(
        process.execPath,
        [
          path.join(ROOT, 'scripts', 'build-symbiotic-geo.mjs'),
          '--dist-dir', tmpGen,
          '--domain-id', DOMAIN_ID,
          '--canonical-origin', CANONICAL_ORIGIN,
          '--vertical', 'CALCULATOR_UTILITY',
          '--indexnow-key', INDEXNOW_KEY,
          '--citation', 'https://www.bls.gov/oes/tables.htm',
          '--citation', 'https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_6_b',
          '--citation', 'https://www.saferproducts.gov/',
        ],
        { stdio: 'inherit' },
      );
      const generatedFacts = path.join(tmpGen, 'data', 'page-facts.json');
      if (writeFacts) {
        fs.mkdirSync(path.dirname(publicFactsPath), { recursive: true });
        fs.copyFileSync(generatedFacts, publicFactsPath);
      }
      fs.mkdirSync(path.join(outDir, 'data'), { recursive: true });
      fs.copyFileSync(generatedFacts, path.join(outDir, 'data', 'page-facts.json'));
    } finally {
      fs.rmSync(tmpGen, { recursive: true, force: true });
    }
  } else {
    fs.mkdirSync(path.join(outDir, 'data'), { recursive: true });
    fs.copyFileSync(publicFactsPath, path.join(outDir, 'data', 'page-facts.json'));
  }

  console.log(`Staged Symbiotic dist at ${outDir}`);
}

main();
