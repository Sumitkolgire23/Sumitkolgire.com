const fs = require('fs');
const path = require('path');

const clientHtmlPath = path.join(__dirname, '../.next/analyze/client.html');
if (!fs.existsSync(clientHtmlPath)) {
  console.error('Error: Bundle analyzer report client.html not found. Run npm run analyze first.');
  process.exit(1);
}

const html = fs.readFileSync(clientHtmlPath, 'utf8');
const match = html.match(/chartData\s*=\s*(.+?);/);
if (!match) {
  console.error('Error: chartData not found in client.html');
  process.exit(1);
}

const data = JSON.parse(match[1]);

let homepageSize = 0;
let articleSize = 0;

data.forEach(item => {
  if (item.label && item.isAsset) {
    if (item.label.includes('app/(site)/page-') || item.label.includes('app/page-')) {
      homepageSize = item.parsedSize || 0;
    }
    if (item.label.includes('app/(site)/(public)/articles/[slug]/page-') || item.label.includes('app/articles/[slug]/page-')) {
      articleSize = item.parsedSize || 0;
    }
  }
});

const homepageKB = homepageSize / 1024;
const articleKB = articleSize / 1024;

console.log('=== BUNDLE SIZE CHECK ===');
console.log(`Homepage Page Chunk Size: ${homepageKB.toFixed(2)} KB`);
console.log(`Article Page Chunk Size: ${articleKB.toFixed(2)} KB`);
console.log('=========================');

let hasWarnings = false;

if (homepageKB > 80) {
  console.warn(`[WARNING] Homepage client-side chunk size (${homepageKB.toFixed(2)} KB) exceeds the 80 KB budget!`);
  hasWarnings = true;
} else {
  console.log(`[PASS] Homepage client-side chunk size is within the 80 KB budget.`);
}

if (articleKB > 60) {
  console.warn(`[WARNING] Article page client-side chunk size (${articleKB.toFixed(2)} KB) exceeds the 60 KB budget!`);
  hasWarnings = true;
} else {
  console.log(`[PASS] Article page client-side chunk size is within the 60 KB budget.`);
}

if (hasWarnings) {
  console.log('\nBundle size verification completed with warnings.');
} else {
  console.log('\nBundle size verification completed successfully.');
}
