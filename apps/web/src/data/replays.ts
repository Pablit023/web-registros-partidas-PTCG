// Las repeticiones que comparten otras personas. Las tuyas salen de tus partidas, sin pedir nada.

import type { SharedReplay, SharedReplayLog } from '@pokehub/domain/social';
import { api } from './api';

export async function loadFriendsReplays(): Promise<SharedReplay[]> {
  return (await api<{ replays: SharedReplay[] }>('GET', '/me/friends/replays')).replays;
}

export function loadReplay(username: string, id: string): Promise<SharedReplayLog> {
  return api('GET', `/users/${encodeURIComponent(username)}/replays/${encodeURIComponent(id)}`);
}
