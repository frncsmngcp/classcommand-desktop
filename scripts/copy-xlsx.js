const fs = require('node:fs/promises');
const path = require('node:path');

async function main() {
  const projectRoot = path.resolve(__dirname, '..');
  const source = path.join(projectRoot, 'node_modules', 'xlsx', 'dist', 'xlsx.full.min.js');
  const target = path.join(projectRoot, 'app', 'xlsx.full.min.js');
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.copyFile(source, target);
  console.log(`Copied ${source} -> ${target}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
