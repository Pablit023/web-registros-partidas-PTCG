import type { FastifyRequest } from 'fastify';
import { isIPv6 } from 'node:net';

/**
 * De quién es una petición, para contar intentos. En IPv6 cada casa tiene millones de direcciones, así
 * que cuenta la red (los primeros 64 bits) y no la dirección.
 */
export function ipKey(ip: string): string {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1];
  if (v4) return v4;
  if (!isIPv6(ip)) return ip;
  const [head = '', tail] = ip.split('%')[0]?.toLowerCase().split('::') ?? [];
  const groups = head.split(':').filter(Boolean);
  const after = tail?.split(':').filter(Boolean) ?? [];
  const zeros = Array<string>(Math.max(8 - groups.length - after.length, 0)).fill('0');
  const all = [...groups, ...zeros, ...after].slice(0, 4);
  return `${all.map((group) => group.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

export const clientKey = (request: FastifyRequest) => ipKey(request.ip);
