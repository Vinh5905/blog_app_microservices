import { execFileSync } from 'node:child_process';
import { seed } from './demo-data.mjs';

function docker(...args) {
  return execFileSync('docker', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

function checkLocal() {
  const host =
    process.env.DOCKER_HOST ||
    docker('context', 'inspect', '--format', '{{.Endpoints.docker.Host}}');
  if (!/^(unix:\/\/\/|npipe:\/\/\/\/\.\/pipe\/)/.test(host) || process.env.DOCKER_CONTEXT) {
    throw Error('Use the local Docker socket');
  }
  const ids = docker('compose', 'ps', '-q').split(/\s+/);
  const services = new Map(
    JSON.parse(docker('inspect', ...ids)).map((c) => [
      c.Config.Labels['com.docker.compose.service'],
      c,
    ]),
  );
  for (const name of [
    'mysql',
    'userauthservice',
    'postservice',
    'commentservice',
    'api-gateway-server',
    'blog-client',
  ]) {
    if (services.get(name)?.State.Health?.Status !== 'healthy')
      throw Error('Wait for local Compose');
  }
  const ports = services.get('blog-client').NetworkSettings.Ports['8080/tcp'];
  if (!ports?.some((p) => p.HostPort === '3000' && ['0.0.0.0', '127.0.0.1'].includes(p.HostIp)))
    throw Error('Unexpected port');
  for (const [type, service, db] of [
    ['AUTH', 'userauthservice', 'userdb'],
    ['POST', 'postservice', 'postdb'],
    ['COMMENT', 'commentservice', 'commentdb'],
  ]) {
    if (
      !services
        .get(service)
        .Config.Env.some((v) => v.split('?')[0] === 'DB_URL=jdbc:mysql://mysql:3306/' + db) ||
      !services
        .get('api-gateway-server')
        .Config.Env.includes(type + '_SERVICE_URL=http://' + service + ':8080')
    ) {
      throw Error('Unexpected service destination');
    }
  }
}

async function request(path, token, body) {
  const response = await fetch('http://127.0.0.1:3000/api' + path, {
    method: body ? 'POST' : 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: JSON.stringify(body),
  });
  if (response.status === 409 && path === '/auth/signup') return null;
  if (!response.ok) throw Error(path + ' returned ' + response.status);
  return response.json();
}

try {
  checkLocal();
  const password = process.env.BLOG_DEMO_PASSWORD;
  if (!password || password.length < 8 || Buffer.byteLength(password) > 72)
    throw Error('Set BLOG_DEMO_PASSWORD (8–72 bytes)');
  console.log('Created', await seed(request, password));
} catch (error) {
  console.error(error.code ? 'Check local Docker Desktop and Compose.' : error.message);
  process.exitCode = 1;
}
