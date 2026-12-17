import Link from 'next/link';
import { Card } from '@/components/shared/Card';

export default function VolunteerSlotPage() {
  return (
    <div className="space-y-4">
      <Card
        title="Volunteer Operations Workflows (Owned by Lucky)"
        subtitle="Integration slot wired to Teammate 1's published API contracts"
      >
        <p className="text-sm text-slate-700">
          This route group (<code>/volunteer/*</code>) is reserved for Lucky&apos;s Volunteer task
          feed, explicit task confirmation UI, completion evidence upload, and Volunteer Strands
          agent. It consumes Teammate 1&apos;s authenticated endpoints:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600">
          <li><code>PUT /volunteers/profile</code> &amp; <code>GET /tasks/nearby</code></li>
          <li><code>POST /tasks/{'{id}'}/accept</code> (requires <code>explicitConfirmation: true</code>)</li>
          <li><code>PATCH /tasks/{'{id}'}/status</code> &amp; <code>POST /tasks/{'{id}'}/complete</code></li>
          <li><code>POST /donations/{'{id}'}/handover</code></li>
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
