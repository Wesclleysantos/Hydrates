const { spawn } = require('node:child_process');
const dgram = require('node:dgram');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { toQR } = require('toqr');

const root = path.resolve(__dirname, '../..');
const apiPort = 8000;
const metroPort = 8081;
const virtualInterface = /virtual|vethernet|wsl|docker|vmware|vbox|vpn|tunnel|\btap\b|\btun\b|tailscale|zerotier|bluetooth|loopback|wireguard|hamachi/i;
let backend;
let expo;
let stopping = false;

function isPrivateIPv4(address) {
  if (!net.isIPv4(address)) return false;
  const [first, second] = address.split('.').map(Number);
  return first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
}

function selectLanAddress(interfaces, preferred, requested) {
  const entries = Object.entries(interfaces).flatMap(([name, addresses]) =>
    (addresses || []).filter((item) => !item.internal && (item.family === 'IPv4' || item.family === 4) && isPrivateIPv4(item.address))
      .map((item) => ({ name, address: item.address })));
  if (requested) {
    if (!entries.some((item) => item.address === requested)) {
      throw new Error('O IP informado precisa ser um IPv4 privado deste computador.');
    }
    return requested;
  }
  const candidates = [...new Set(entries.filter((item) => !virtualInterface.test(item.name)).map((item) => item.address))];
  if (candidates.includes(preferred)) return preferred;
  if (candidates.length === 1) return candidates[0];
  if (!candidates.length) throw new Error('Nenhum IPv4 privado de rede local foi encontrado. Conecte o notebook ao Wi-Fi.');
  throw new Error(`Há mais de um IP local (${candidates.join(', ')}). Informe o IP do Wi-Fi com --ip.`);
}

function defaultRouteAddress() {
  return new Promise((resolve) => {
    const socket = dgram.createSocket('udp4');
    const finish = (address) => { try { socket.close(); } catch {} resolve(address); };
    socket.once('error', () => finish(null));
    // UDP connect selects a local route without sending a packet.
    socket.connect(9, '192.0.2.1', () => finish(socket.address().address));
  });
}

function qrSvg(url) {
  const matrix = toQR(url);
  const size = Math.sqrt(matrix.length);
  const margin = 4;
  const pixels = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (matrix[y * size + x]) pixels.push(`M${x + margin} ${y + margin}h1v1h-1z`);
    }
  }
  const extent = size + margin * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 ${extent} ${extent}" shape-rendering="crispEdges"><rect width="${extent}" height="${extent}" fill="white"/><path fill="black" d="${pixels.join('')}"/></svg>\n`;
}

function canBind(host, port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen({ host, port, exclusive: true }, () => server.close(() => resolve(true)));
  });
}

async function checkUrl(url, predicate) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return response.ok && predicate(await response.text());
  } catch { return false; }
}

const apiReady = (ip) => checkUrl(`http://${ip}:${apiPort}/`, (body) => {
  try { return JSON.parse(body).mensagem === 'API Hydrates funcionando!'; } catch { return false; }
});
const metroReady = (ip) => checkUrl(`http://${ip}:${metroPort}/status`, (body) => body.includes('packager-status:running'));
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function stopChildren() {
  stopping = true;
  for (const child of [expo, backend]) {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
  }
}

process.on('exit', stopChildren);
process.on('SIGINT', () => { stopChildren(); process.exit(130); });
process.on('SIGTERM', () => { stopChildren(); process.exit(143); });

async function ensureApi(ip) {
  if (await apiReady(ip)) return;
  if (!(await canBind(ip, apiPort))) throw new Error(`A porta ${apiPort} no IP local está ocupada. Confira a API em execução.`);
  const directory = path.join(root, 'backend');
  const python = path.join(directory, '.venv', ...(process.platform === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python']));
  if (!fs.existsSync(python) || !fs.existsSync(path.join(directory, '.env'))) {
    throw new Error('Configure backend/.venv e backend/.env antes de iniciar a API.');
  }
  console.log(`Iniciando a API em http://${ip}:${apiPort}...`);
  backend = spawn(python, ['-m', 'uvicorn', 'app.main:app', '--host', ip, '--port', String(apiPort)], { cwd: directory, stdio: 'inherit' });
  backend.on('error', (error) => { console.error(error.message); stopChildren(); process.exitCode = 1; });
  backend.on('exit', (code) => {
    if (!stopping && code !== null && code !== 0) {
      console.error('A API encerrou. Confira o log acima e a configuração do MySQL.');
      stopChildren();
      process.exitCode = 1;
    }
  });
  for (let attempt = 0; attempt < 40 && !stopping; attempt += 1) {
    if (await apiReady(ip)) return;
    if (backend.exitCode !== null) break;
    await pause(750);
  }
  throw new Error('A API não respondeu na rede local. Confira o log e o MySQL.');
}

function parseArgs(args) {
  const options = { ip: process.env.HYDRATES_LAN_IP || '', clear: false, check: false, help: false };
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--ip') {
      options.ip = args[++i];
      if (!options.ip || options.ip.startsWith('-')) throw new Error('Informe um IP depois de --ip.');
    } else if (arg.startsWith('--ip=')) {
      options.ip = arg.slice(5);
      if (!options.ip) throw new Error('Informe um IP depois de --ip.');
    } else if (arg === '--clear' || arg === '-c') options.clear = true;
    else if (arg === '--check') options.check = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`Opção desconhecida: ${arg}`);
  }
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log('npm run mobile:device [-- --ip 192.168.1.10] [--clear] [--check]\nInicia a API e o Expo Go pela rede local. --check apenas consulta a configuração.');
    return;
  }
  const preferred = options.ip ? null : await defaultRouteAddress();
  const ip = selectLanAddress(os.networkInterfaces(), preferred, options.ip);
  const apiUrl = `http://${ip}:${apiPort}`;
  const expoUrl = `exp://${ip}:${metroPort}`;
  console.log(`API: ${apiUrl}\nExpo Go: ${expoUrl}`);
  if (options.check) {
    console.log(`API ${await apiReady(ip) ? 'ativa' : 'inativa'} | Metro ${await metroReady(ip) ? 'ativo' : 'inativo'}`);
    return;
  }
  if (!(await canBind('0.0.0.0', metroPort))) throw new Error(`A porta ${metroPort} está ocupada ou bloqueada. Encerre o outro Expo e tente novamente.`);
  await ensureApi(ip);
  const env = { ...process.env, EXPO_PUBLIC_API_URL: apiUrl, REACT_NATIVE_PACKAGER_HOSTNAME: ip };
  if (process.allowedNodeEnvironmentFlags.has('--use-system-ca') && !/(^|\s)--use-system-ca(\s|$)/.test(env.NODE_OPTIONS || '')) {
    env.NODE_OPTIONS = `${env.NODE_OPTIONS || ''} --use-system-ca`.trim();
  }
  expo = spawn(process.execPath, [path.join(__dirname, 'expo-cli.cjs'), 'start', '--go', '--lan', '--port', String(metroPort), ...(options.clear ? ['--clear'] : [])], {
    cwd: path.join(root, 'mobile'), env, stdio: 'inherit',
  });
  expo.on('error', (error) => { console.error(error.message); stopChildren(); process.exitCode = 1; });
  expo.on('exit', (code) => { stopChildren(); process.exitCode = code ?? 1; });
  for (let attempt = 0; attempt < 90 && !stopping; attempt += 1) {
    if (await metroReady(ip)) {
      const directory = path.join(root, 'mobile', '.expo');
      fs.mkdirSync(directory, { recursive: true });
      const qrPath = path.join(directory, 'device-qr.svg');
      fs.writeFileSync(qrPath, qrSvg(expoUrl));
      console.log(`\nQR do Expo Go: ${qrPath}\nAbra o arquivo no notebook ou use ${expoUrl} no celular.`);
      return;
    }
    await pause(1000);
  }
  if (!stopping) throw new Error('O Expo não respondeu na rede local. Confira o log acima.');
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`Hydrates Expo: ${error.message}`);
    stopChildren();
    process.exitCode = 1;
  });
}

module.exports = { isPrivateIPv4, selectLanAddress, qrSvg, parseArgs };
