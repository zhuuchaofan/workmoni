import fs from 'node:fs';
import path from 'node:path';

const distSingleDir = path.resolve('dist-single');
const sourceHtml = path.join(distSingleDir, 'index.html');
const targetHtml = path.join(distSingleDir, '您已通过面试.html');

if (!fs.existsSync(sourceHtml)) {
  throw new Error(`Single-file build output not found: ${sourceHtml}`);
}

fs.copyFileSync(sourceHtml, targetHtml);
const stat = fs.statSync(targetHtml);
console.log(`Generated offline single-file HTML: ${targetHtml} (${(stat.size / 1024).toFixed(1)} KB)`);
