const test = require('node:test');
const assert = require('node:assert/strict');
const { isPrivateIPv4, selectLanAddress, qrSvg, parseArgs } = require('./start-expo-device.cjs');

const interfaces = {
  'Wi-Fi': [{ address: '192.168.100.84', family: 'IPv4', internal: false }],
  'vEthernet (WSL)': [{ address: '172.20.0.1', family: 'IPv4', internal: false }],
  Loopback: [{ address: '127.0.0.1', family: 'IPv4', internal: true }],
};

test('aceita apenas endereços IPv4 privados', () => {
  for (const address of ['10.1.2.3', '172.16.0.1', '172.31.255.254', '192.168.1.5']) assert.equal(isPrivateIPv4(address), true);
  for (const address of ['127.0.0.1', '172.32.0.1', '8.8.8.8', '169.254.1.2', '::1', 'inválido']) assert.equal(isPrivateIPv4(address), false);
});

test('ignora interfaces virtuais na seleção automática', () => {
  assert.equal(selectLanAddress(interfaces, '172.20.0.1'), '192.168.100.84');
});

test('pede escolha quando há duas redes físicas possíveis', () => {
  const multiple = { ...interfaces, Ethernet: [{ address: '10.1.2.3', family: 4, internal: false }] };
  assert.equal(selectLanAddress(multiple, '10.1.2.3'), '10.1.2.3');
  assert.throws(() => selectLanAddress(multiple, null), /mais de um IP/);
  assert.equal(selectLanAddress(multiple, null, '192.168.100.84'), '192.168.100.84');
  assert.throws(() => selectLanAddress(multiple, null, '192.168.1.9'), /deste computador/);
});

test('gera um QR com margem e valida as opções', () => {
  const svg = qrSvg('exp://192.168.100.84:8081');
  assert.match(svg, /<svg .*viewBox="0 0 \d+ \d+"/);
  assert.match(svg, /<path fill="black" d="M4 4/);
  assert.equal(parseArgs(['--ip', '192.168.100.84', '--clear']).ip, '192.168.100.84');
  assert.equal(parseArgs(['--check']).check, true);
  assert.throws(() => parseArgs(['--ip']), /Informe um IP/);
});
