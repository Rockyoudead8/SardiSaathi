import {
  ConditionalCheckError,
  type ConditionSpec,
  type DataStore,
  type GsiName,
  type StoreItem,
  type TransactOperation,
  type UpdateOptions,
} from './store.js';

function cloneItem<T>(item: T): T {
  return structuredClone(item);
}

function keyOf(pk: string, sk: string): string {
  return `${pk}\u0000${sk}`;
}

function evaluateConditions(
  item: StoreItem | undefined,
  conditions?: ConditionSpec[],
): boolean {
  if (!conditions || conditions.length === 0) return true;
  for (const cond of conditions) {
    switch (cond.type) {
      case 'EXISTS':
        if (!item) return false;
        break;
      case 'NOT_EXISTS':
        if (item) return false;
        break;
      case 'NOT_EXISTS_ATTR':
        if (item && item[cond.attr] !== undefined && item[cond.attr] !== null) return false;
        break;
      case 'EQUALS':
        if (!item || item[cond.attr] !== cond.value) return false;
        break;
      case 'IN':
        if (!item || !cond.values.includes(item[cond.attr])) return false;
        break;
      case 'GTE': {
        const val = item?.[cond.attr];
        if (typeof val !== 'number' || val < cond.value) return false;
        break;
      }
      case 'LTE_SUM_ATTR': {
        const left = item?.[cond.leftAttr];
        const right = item?.[cond.rightAttr];
        if (typeof left !== 'number' || typeof right !== 'number') return false;
        if (left + cond.addValue > right) return false;
        break;
      }
    }
  }
  return true;
}

function applyUpdate(
  existing: StoreItem | undefined,
  pk: string,
  sk: string,
  set?: Record<string, unknown>,
  add?: Record<string, number>,
): StoreItem {
  const next: StoreItem = existing ? cloneItem(existing) : { PK: pk, SK: sk };
  if (set) {
    for (const [k, v] of Object.entries(set)) {
      if (v !== undefined) {
        next[k] = cloneItem(v);
      }
    }
  }
  if (add) {
    for (const [k, delta] of Object.entries(add)) {
      const current = typeof next[k] === 'number' ? (next[k] as number) : 0;
      next[k] = current + delta;
    }
  }
  return next;
}

/**
 * Faithful single-table in-memory store for deterministic unit and concurrency testing.
 * Mirrors DynamoDB conditional writes and atomic TransactWrite rollback semantics.
 */
export class InMemoryDataStore implements DataStore {
  private items = new Map<string, StoreItem>();

  async get<T extends StoreItem = StoreItem>(pk: string, sk: string): Promise<T | null> {
    const found = this.items.get(keyOf(pk, sk));
    return found ? (cloneItem(found) as T) : null;
  }

  async put(item: StoreItem, conditions?: ConditionSpec[]): Promise<void> {
    const k = keyOf(item.PK, item.SK);
    const existing = this.items.get(k);
    if (!evaluateConditions(existing, conditions)) {
      throw new ConditionalCheckError(`Put condition failed for ${item.PK} / ${item.SK}`);
    }
    this.items.set(k, cloneItem(item));
  }

  async update<T extends StoreItem = StoreItem>(
    pk: string,
    sk: string,
    options: UpdateOptions,
  ): Promise<T> {
    const k = keyOf(pk, sk);
    const existing = this.items.get(k);
    if (!evaluateConditions(existing, options.conditions)) {
      throw new ConditionalCheckError(`Update condition failed for ${pk} / ${sk}`);
    }
    const updated = applyUpdate(existing, pk, sk, options.set, options.add);
    this.items.set(k, updated);
    return cloneItem(updated) as T;
  }

  async queryByPk<T extends StoreItem = StoreItem>(
    pk: string,
    skPrefix?: string,
    options?: { scanIndexForward?: boolean; limit?: number },
  ): Promise<T[]> {
    const matched: StoreItem[] = [];
    for (const item of this.items.values()) {
      if (item.PK !== pk) continue;
      if (skPrefix && !item.SK.startsWith(skPrefix)) continue;
      matched.push(cloneItem(item));
    }
    matched.sort((a, b) => a.SK.localeCompare(b.SK));
    if (options?.scanIndexForward === false) {
      matched.reverse();
    }
    if (options?.limit !== undefined) {
      return matched.slice(0, options.limit) as T[];
    }
    return matched as T[];
  }

  async queryGsi<T extends StoreItem = StoreItem>(
    indexName: GsiName,
    pk: string,
    skPrefix?: string,
    options?: { scanIndexForward?: boolean; limit?: number },
  ): Promise<T[]> {
    const pkAttr = `${indexName}PK` as const;
    const skAttr = `${indexName}SK` as const;
    const matched: StoreItem[] = [];
    for (const item of this.items.values()) {
      const itemPk = item[pkAttr];
      const itemSk = item[skAttr];
      if (itemPk !== pk) continue;
      if (skPrefix && (typeof itemSk !== 'string' || !itemSk.startsWith(skPrefix))) continue;
      matched.push(cloneItem(item));
    }
    matched.sort((a, b) => {
      const sa = typeof a[skAttr] === 'string' ? (a[skAttr] as string) : '';
      const sb = typeof b[skAttr] === 'string' ? (b[skAttr] as string) : '';
      return sa.localeCompare(sb);
    });
    if (options?.scanIndexForward === false) {
      matched.reverse();
    }
    if (options?.limit !== undefined) {
      return matched.slice(0, options.limit) as T[];
    }
    return matched as T[];
  }

  async transactWrite(operations: TransactOperation[]): Promise<void> {
    // Stage on a shallow copy of affected keys to guarantee all-or-nothing atomicity.
    const staged = new Map<string, StoreItem>();
    for (const op of operations) {
      if (op.op === 'PUT') {
        const k = keyOf(op.item.PK, op.item.SK);
        const current = staged.get(k) ?? this.items.get(k);
        if (!evaluateConditions(current, op.conditions)) {
          throw new ConditionalCheckError(`Transaction PUT condition failed for ${op.item.PK}`);
        }
        staged.set(k, cloneItem(op.item));
      } else if (op.op === 'UPDATE') {
        const k = keyOf(op.pk, op.sk);
        const current = staged.get(k) ?? this.items.get(k);
        if (!evaluateConditions(current, op.conditions)) {
          throw new ConditionalCheckError(`Transaction UPDATE condition failed for ${op.pk}`);
        }
        staged.set(k, applyUpdate(current, op.pk, op.sk, op.set, op.add));
      } else {
        const k = keyOf(op.pk, op.sk);
        const current = staged.get(k) ?? this.items.get(k);
        if (!evaluateConditions(current, op.conditions)) {
          throw new ConditionalCheckError(`Transaction CHECK failed for ${op.pk}`);
        }
      }
    }

    for (const [k, item] of staged.entries()) {
      this.items.set(k, item);
    }
  }
}
