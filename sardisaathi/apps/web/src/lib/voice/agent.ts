'use server';
import { execFile } from 'node:child_process';
import path from 'node:path';
import type {
  TaskRecord,
  IncidentNeedType,
  VulnerabilitySignals,
} from '@sardisaathi/shared-contracts';

type Selection = { view: 'mine' | 'nearby'; taskId: string | null };
type Draft = VulnerabilitySignals & { needs: IncidentNeedType[]; affectedCount: number | null };
// One turn, no browser-chosen endpoints. Only minimal snapshots enter the Python process.
let running = 0;
export async function assist(
  mode: 'report' | 'tasks',
  text: string,
  areaId: string,
  token?: string,
) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
  if (
    !base?.startsWith('https://') ||
    !process.env.BEDROCK_MODEL_ID ||
    !process.env.AWS_REGION ||
    !token ||
    typeof token !== 'string' ||
    token.length > 8192 ||
    running >= 3 ||
    typeof text !== 'string' ||
    !text.trim() ||
    text.length > 2000 ||
    !['report', 'tasks'].includes(mode) ||
    typeof areaId !== 'string' ||
    !/^[-\w]{2,64}$/.test(areaId)
  )
    return null;
  running++;
  try {
    const read = async (route: string) => {
      const res = await fetch(base + route, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw Error();
      return res.json();
    };
    const { role, userId } = await read('/session');
    if (!userId || role !== (mode === 'tasks' ? 'VOLUNTEER' : 'CITIZEN')) return null;
    const snapshots: Record<string, unknown> = { '/session': { role, userId } };
    if (mode === 'tasks') {
      const route = '/tasks/nearby?areaId=' + areaId;
      const { items }: { items: TaskRecord[] } = await read(route);
      snapshots[route] = {
        items: items
          .slice(0, 30)
          .map(
            ({
              taskId,
              title,
              taskType,
              priorityLevel,
              needTypes,
              status,
              areaId,
              assignedVolunteerId,
              updatedAt,
            }) => ({
              taskId,
              title,
              taskType,
              priorityLevel,
              needTypes,
              status,
              areaId,
              assignedVolunteerId,
              updatedAt,
            }),
          ),
      };
    }
    const cwd = path.resolve(process.cwd(), '../../services/agents');
    const python = path.join(
      cwd,
      '.venv',
      process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
    );
    const raw = await new Promise<string>((resolve, reject) => {
      const child = execFile(
        python,
        ['-X', 'utf8', 'turn.py'],
        { cwd, timeout: 20000, maxBuffer: 65536, windowsHide: true },
        (err, out) => (err ? reject(err) : resolve(out)),
      );
      child.stdin?.on('error', reject);
      child.stdin?.end(JSON.stringify({ mode, text, areaId, snapshots }));
    });
    return mode === 'tasks'
      ? { selection: JSON.parse(raw) as Selection }
      : { draft: JSON.parse(raw) as Draft };
  } catch {
    // No transcript, bearer, signed URL or child output in logs.
    console.warn('Voice agent unavailable; using guided input.');
    return null;
  } finally {
    running--;
  }
}
