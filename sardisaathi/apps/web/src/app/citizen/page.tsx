import Link from 'next/link';
import { Card } from '@/components/shared/Card';

export default function CitizenSlotPage() {
  return (
    <div className="space-y-4">
      <Card
        title="Citizen Workflows (Owned by Lucky)"
        subtitle="Integration slot wired to Teammate 1's published API contracts"
      >
        <p className="text-sm text-slate-700">
          This route group (<code>/citizen/*</code>) is reserved for Lucky&apos;s Citizen UI and
          Hindi/English/Hinglish voice reporting agent. It consumes Teammate 1&apos;s backend
          endpoints:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600">
          <li><code>POST /voice/upload-url</code> &amp; <code>POST /voice/transcribe</code> — voice recording &amp; async Transcribe</li>
          <li><code>POST /incidents</code> &amp; <code>GET /incidents/{'{id}'}</code> — emergency reporting &amp; secure token tracking</li>
          <li><code>GET /shelters</code> — verified shelter discovery</li>
          <li><code>POST /donations</code>, <code>GET /donations/demand</code>, <code>GET /rewards/balance</code>, <code>GET /rewards/catalogue</code></li>
        </ul>
        <div className="mt-4">
          <Link href="/" className="text-xs font-semibold text-sky-700 hover:underline">
            ← Back to Role-Aware Cold Wave Home
          </Link>
        </div>
      </Card>
    </div>
  );
}
