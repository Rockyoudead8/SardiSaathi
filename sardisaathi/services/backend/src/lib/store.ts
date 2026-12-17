export interface StoreItem extends Record<string, unknown> {
  PK: string;
  SK: string;
  GSI1PK?: string;
  GSI1SK?: string;
  GSI2PK?: string;
  GSI2SK?: string;
  GSI3PK?: string;
  GSI3SK?: string;
  ttlEpoch?: number;
}

export type GsiName = 'GSI1' | 'GSI2' | 'GSI3';

export type ConditionSpec =
  | { type: 'EXISTS' }
  | { type: 'NOT_EXISTS' }
  | { type: 'EQUALS'; attr: string; value: unknown }
  | { type: 'IN'; attr: string; values: unknown[] }
  | { type: 'NOT_EXISTS_ATTR'; attr: string }
  | { type: 'GTE'; attr: string; value: number }
  | { type: 'LTE_SUM_ATTR'; leftAttr: string; addValue: number; rightAttr: string };

export interface UpdateOptions {
  set?: Record<string, unknown>;
  add?: Record<string, number>;
  conditions?: ConditionSpec[];
}

export type TransactOperation =
  | {
      op: 'PUT';
      item: StoreItem;
      conditions?: ConditionSpec[];
    }
  | {
      op: 'UPDATE';
      pk: string;
      sk: string;
      set?: Record<string, unknown>;
      add?: Record<string, number>;
      conditions?: ConditionSpec[];
    }
  | {
      op: 'CHECK';
      pk: string;
      sk: string;
      conditions: ConditionSpec[];
    };

export class ConditionalCheckError extends Error {
  constructor(message = 'Conditional check failed') {
    super(message);
    this.name = 'ConditionalCheckError';
  }
}

export interface DataStore {
  get<T extends StoreItem = StoreItem>(pk: string, sk: string): Promise<T | null>;
  put(item: StoreItem, conditions?: ConditionSpec[]): Promise<void>;
  update<T extends StoreItem = StoreItem>(pk: string, sk: string, options: UpdateOptions): Promise<T>;
  queryByPk<T extends StoreItem = StoreItem>(
    pk: string,
    skPrefix?: string,
    options?: { scanIndexForward?: boolean; limit?: number },
  ): Promise<T[]>;
  queryGsi<T extends StoreItem = StoreItem>(
    indexName: GsiName,
    pk: string,
    skPrefix?: string,
    options?: { scanIndexForward?: boolean; limit?: number },
  ): Promise<T[]>;
  transactWrite(operations: TransactOperation[]): Promise<void>;
}
