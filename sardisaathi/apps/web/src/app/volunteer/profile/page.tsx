'use client';
import { useState } from 'react';
import { Input, Panel, field } from '@/components/shared/Workspace';
import { useSubmission } from '@/components/shared/Submission';
import { AREA_OPTIONS, useSession } from '@/lib/auth/session';
import { relief } from '@/lib/api/relief';
export default function Profile() {
  const s = useSession(),
    { run, busy, feedback } = useSubmission();
  const [saved, set] = useState('');
  const area = AREA_OPTIONS.find((a) => a.areaId === s.areaId)?.label;
  return (
    <Panel title="Update availability">
      <form
        className="stack"
        onChange={() => set('')}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const list = (key: string) =>
            field(f, key)
              .split(',')
              .map((v) => v.trim())
              .filter(Boolean);
          void run(async () => {
            const profile = await relief(s).profile({
              areaId: s.areaId,
              displayName: field(f, 'name') || undefined,
              available: field(f, 'availability') === 'yes',
              skills: list('skills'),
              resources: list('resources'),
              radiusKm: Number(field(f, 'radius')),
            });
            set(
              `${profile.displayName} · ${profile.available ? 'Available' : 'Off duty'} · ${area}`,
            );
          });
        }}
      >
        <p>
          This replaces your dispatch preferences for {area}. Enter all current skills and
          resources. Going off duty does not cancel active tasks.
        </p>
        <fieldset className="fields" disabled={busy}>
          <Input
            name="name"
            label="Display name (optional)"
            required={false}
            minLength={2}
            maxLength={100}
          />
          <label>
            Availability
            <select name="availability" required defaultValue="">
              <option value="">Choose status</option>
              <option value="yes">Available</option>
              <option value="no">Off duty</option>
            </select>
          </label>
          <Input name="radius" label="Travel radius (km)" type="number" min={1} max={100} />
          <Input
            name="skills"
            label="Skills (comma separated)"
            placeholder="Hindi, first aid"
            required={false}
          />
          <Input
            name="resources"
            label="Resources (comma separated)"
            placeholder="Transport, blankets"
            required={false}
          />
        </fieldset>
        {feedback}
        {saved && (
          <p role="status" className="notice">
            {saved}
          </p>
        )}
        <button className="primary" disabled={busy}>
          Save availability
        </button>
      </form>
    </Panel>
  );
}
