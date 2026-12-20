import { Panel, human, time, Empty } from './Workspace';
import type { IntelligenceOverviewResponse as Overview } from '@sardisaathi/shared-contracts';
export function Gaps({ info }: { info: Pick<Overview, 'updatedAt' | 'resourceGaps'> }) {
  return (
    <Panel title="Supply gaps" aside={<small>Estimated · {time(info.updatedAt, true)}</small>}>
      {info.resourceGaps.length ? (
        info.resourceGaps.map((g) => (
          <div key={g.itemCategory} className="row">
            <div>
              <strong>{human(g.itemCategory)}</strong>
              <small>
                {g.availableShelterStock} stocked · {g.estimatedActiveNeed} estimated need
              </small>
            </div>
            <b>{g.shortageQuantity} short</b>
          </div>
        ))
      ) : (
        <Empty>No shortages recorded for this area.</Empty>
      )}
    </Panel>
  );
}
