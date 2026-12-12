const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const workspace = path.resolve(__dirname, '..', '..');
const localDir = path.join(workspace, '.local');
const envPath = path.join(localDir, 'eventora-docker.env');
fs.mkdirSync(localDir, { recursive: true });
if (fs.existsSync(envPath)) {
    console.log('The ignored Docker test environment already exists; it was left unchanged.');
    process.exit(0);
}
const rootUser = 'eventora_root';
const appUser = 'eventora_app';
const rootPassword = crypto.randomBytes(32).toString('base64url');
const appPassword = crypto.randomBytes(32).toString('base64url');
const jwtSecret = crypto.randomBytes(48).toString('base64url');
const values = [
    `EVENTORA_MONGO_ROOT_USER=${rootUser}`,
    `EVENTORA_MONGO_ROOT_PASSWORD=${rootPassword}`,
    `EVENTORA_MONGO_APP_USER=${appUser}`,
    `EVENTORA_MONGO_APP_PASSWORD=${appPassword}`,
    `EVENTORA_JWT_SECRET=${jwtSecret}`,
    `EVENTORA_TEST_MONGO_URI=mongodb://${appUser}:${appPassword}@127.0.0.1:27019/eventora_demo?authSource=eventora_demo`,
    'EVENTORA_APP_ORIGIN=http://localhost:8088',
    'EVENTORA_WEB_PORT=8088'
].join('\n') + '\n';
fs.writeFileSync(envPath, values, { flag: 'wx', mode: 0o600 });
console.log('Created the ignored Eventora Docker test environment. Credential values were not displayed.');
