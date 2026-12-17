const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const windows = process.platform === 'win32';
const sdkCandidates = [
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
  windows && process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
  process.platform === 'darwin' && path.join(os.homedir(), 'Library', 'Android', 'sdk'),
  path.join(os.homedir(), 'Android', 'Sdk'),
].filter(Boolean);
const sdk = sdkCandidates.find((candidate) => fs.existsSync(path.join(candidate, 'platform-tools', windows ? 'adb.exe' : 'adb')));
const avdName = process.env.HYDRATES_ANDROID_AVD || 'Hydrates_Pixel_API_35';
const apiUrl = process.env.HYDRATES_EMULATOR_API_URL || 'http://10.0.2.2:8000';
let backend;
let expo;

function stopBackend() {
  if (backend && backend.exitCode === null) backend.kill();
}

process.on('exit', stopBackend);
process.on('SIGINT', () => {
  if (expo) expo.kill('SIGINT');
  stopBackend();
  process.exit(130);
});
process.on('SIGTERM', () => {
  if (expo) expo.kill();
  stopBackend();
  process.exit(143);
});

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function apiReady() {
  try {
    const response = await fetch('http://127.0.0.1:8000/', { signal: AbortSignal.timeout(2500) });
    return response.ok && (await response.json()).mensagem === 'API Hydrates funcionando!';
  } catch {
    return false;
  }
}

async function ensureApi() {
  if (await apiReady()) return;
  const backendDir = path.join(root, 'backend');
  const python = path.join(backendDir, '.venv', ...(windows ? ['Scripts', 'python.exe'] : ['bin', 'python']));
  if (!fs.existsSync(python) || !fs.existsSync(path.join(backendDir, '.env'))) {
    throw new Error('Inicie a API na porta 8000 ou configure backend/.venv e backend/.env.');
  }
  console.log('Iniciando a API local do Hydrates...');
  backend = spawn(python, ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000'], {
    cwd: backendDir,
    stdio: 'inherit',
  });
  let spawnError;
  backend.on('error', (error) => { spawnError = error; });
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (spawnError) throw spawnError;
    if (await apiReady()) return;
    if (backend.exitCode !== null) break;
    await pause(750);
  }
  throw new Error('A API não iniciou na porta 8000. Confira o log e a conexão MySQL.');
}

function runAdb(adb, args) {
  try {
    return execFileSync(adb, args, { encoding: 'utf8', timeout: 8000, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    return '';
  }
}

function findEmulator(adb) {
  const devices = runAdb(adb, ['devices']).split(/\r?\n/);
  for (const line of devices) {
    const match = /^(emulator-\d+)\s+device$/.exec(line.trim());
    if (match && runAdb(adb, ['-s', match[1], 'emu', 'avd', 'name']).split(/\r?\n/)[0].trim() === avdName) return match[1];
  }
  return null;
}

async function ensureEmulator(adb, emulator, env) {
  let serial = findEmulator(adb);
  if (!serial) {
    const available = execFileSync(emulator, ['-list-avds'], { encoding: 'utf8', timeout: 15000 }).split(/\r?\n/).map((name) => name.trim());
    if (!available.includes(avdName)) throw new Error(`Dispositivo ${avdName} não encontrado no Android Studio.`);
    console.log(`Iniciando ${avdName}...`);
    const logDir = path.join(root, 'mobile', '.expo');
    fs.mkdirSync(logDir, { recursive: true });
    const logPath = path.join(logDir, 'android-emulator.log');
    const log = fs.openSync(logPath, 'a');
    const device = spawn(emulator, ['-avd', avdName], { env, detached: true, stdio: ['ignore', log, log] });
    fs.closeSync(log);
    let deviceError;
    let deviceExit;
    device.on('error', (error) => { deviceError = error; });
    device.on('exit', (code) => { deviceExit = code ?? 1; });
    device.unref();
    for (let attempt = 0; attempt < 120 && !serial; attempt += 1) {
      if (deviceError) throw deviceError;
      if (deviceExit !== undefined) throw new Error(`O emulador encerrou. Consulte ${logPath}.`);
      await pause(2000);
      serial = findEmulator(adb);
    }
  }
  if (!serial) throw new Error('O emulador não apareceu no ADB. Verifique a janela do Android Emulator.');
  for (let attempt = 0; attempt < 240; attempt += 1) {
    if (runAdb(adb, ['-s', serial, 'shell', 'getprop', 'sys.boot_completed']) === '1') return serial;
    if (attempt > 0 && attempt % 15 === 0) console.log('Aguardando a inicialização do Android...');
    await pause(2000);
  }
  throw new Error('O Android demorou para inicializar. Confira a janela do emulador.');
}

function portAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}

async function main() {
  if (process.argv.includes('--help')) {
    console.log('npm run mobile:emulator [-- --clear]\nInicia a API local, o AVD Hydrates e o Expo.');
    return;
  }
  if (!sdk) throw new Error('Android SDK não encontrado. Instale platform-tools e emulator ou configure ANDROID_HOME.');
  const adb = path.join(sdk, 'platform-tools', windows ? 'adb.exe' : 'adb');
  const emulator = path.join(sdk, 'emulator', windows ? 'emulator.exe' : 'emulator');
  if (!fs.existsSync(emulator)) throw new Error('O componente Android Emulator não está instalado no SDK.');
  const env = {
    ...process.env,
    ANDROID_HOME: sdk,
    ANDROID_SDK_ROOT: sdk,
    PATH: [path.dirname(adb), path.dirname(emulator), process.env.PATH].filter(Boolean).join(path.delimiter),
    EXPO_PUBLIC_API_URL: apiUrl,
  };
  if (process.allowedNodeEnvironmentFlags.has('--use-system-ca')) {
    const options = process.env.NODE_OPTIONS || '';
    if (!/(^|\s)--use-system-ca(\s|$)/.test(options)) env.NODE_OPTIONS = `${options} --use-system-ca`.trim();
  }
  await ensureApi();
  const serial = await ensureEmulator(adb, emulator, env);
  let port = 8081;
  while (port <= 8090 && !(await portAvailable(port))) port += 1;
  if (port > 8090) throw new Error('Nenhuma porta Metro livre entre 8081 e 8090.');
  runAdb(adb, ['-s', serial, 'reverse', `tcp:${port}`, `tcp:${port}`]);
  console.log(`Expo no Android ${serial}; API ${apiUrl}`);
  expo = spawn(process.execPath, [path.join(__dirname, 'expo-cli.cjs'), 'start', '--android', '--localhost', '--port', String(port), ...process.argv.slice(2)], {
    cwd: path.join(root, 'mobile'),
    env: { ...env, ANDROID_SERIAL: serial },
    stdio: 'inherit',
  });
  expo.on('error', (error) => { console.error(error.message); stopBackend(); process.exitCode = 1; });
  expo.on('exit', (code) => { stopBackend(); process.exitCode = code ?? 1; });
}

main().catch((error) => {
  console.error(`Hydrates Android: ${error.message}`);
  stopBackend();
  process.exitCode = 1;
});
