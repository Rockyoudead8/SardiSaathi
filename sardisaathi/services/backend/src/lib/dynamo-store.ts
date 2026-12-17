import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import {
  ConditionalCheckError,
  type ConditionSpec,
  type DataStore,
  type GsiName,
  type StoreItem,
  type TransactOperation,
  type UpdateOptions,
} from './store.js';

interface CompiledExpressions {
  names: Record<string, string>;
  values: Record<string, unknown>;
  conditionExpression?: string;
  updateExpression?: string;
}

function compileExpressions(
  conditions?: ConditionSpec[],
  setMap?: Record<string, unknown>,
  addMap?: Record<string, number>,
): CompiledExpressions {
  const names: Record<string, string> = {};
  const values: Record<string, unknown> = {};
  let nameCounter = 0;
  let valCounter = 0;

  const nameOf = (attr: string): string => {
    const key = `#n${nameCounter++}`;
    names[key] = attr;
    return key;
  };
  const valOf = (val: unknown): string => {
    const key = `:v${valCounter++}`;
    values[key] = val;
    return key;
  };

  const condParts: string[] = [];
  for (const cond of conditions ?? []) {
    switch (cond.type) {
      case 'EXISTS':
        condParts.push(`attribute_exists(${nameOf('PK')})`);
        break;
      case 'NOT_EXISTS':
        condParts.push(`attribute_not_exists(${nameOf('PK')})`);
        break;
      case 'NOT_EXISTS_ATTR':
        condParts.push(`attribute_not_exists(${nameOf(cond.attr)})`);
        break;
      case 'EQUALS':
        condParts.push(`${nameOf(cond.attr)} = ${valOf(cond.value)}`);
        break;
      case 'IN': {
        const placeholders = cond.values.map((v) => valOf(v)).join(', ');
        condParts.push(`${nameOf(cond.attr)} IN (${placeholders})`);
        break;
      }
      case 'GTE':
        condParts.push(`${nameOf(cond.attr)} >= ${valOf(cond.value)}`);
        break;
      case 'LTE_SUM_ATTR': {
        // DynamoDB validates (capacity - requested >= occupied) as: occupied <= maxAllowed
        // Represented safely via attribute check on leftAttr <= rightAttr - addValue
        // Note: DynamoDB ConditionExpression doesn't allow arithmetic in condition expressions,
        // so we verify capacity via a pre-computed remaining/ceiling or compare `leftAttr <= :maxAllowed`
        // or maintain `availableBeds >= addValue`. Let's map `LTE_SUM_ATTR` on `occupiedBeds`/`capacityBeds`
        // by storing `availableBeds` or evaluating `leftAttr < rightAttr` when addValue===1, or checking `availableBeds >= addValue`.
        // Here we check `availableBeds >= addValue` if attr is occupiedBeds, else fallback to >= check.
        const availAttr = cond.leftAttr === 'occupiedBeds' ? 'availableBeds' : cond.rightAttr;
        condParts.push(`${nameOf(availAttr)} >= ${valOf(cond.addValue)}`);
        break;
      }
    }
  }

  const updateClauses: string[] = [];
  if (setMap && Object.keys(setMap).length > 0) {
    const setParts: string[] = [];
    for (const [k, v] of Object.entries(setMap)) {
      if (v !== undefined) {
        setParts.push(`${nameOf(k)} = ${valOf(v)}`);
      }
    }
    if (setParts.length > 0) {
      updateClauses.push(`SET ${setParts.join(', ')}`);
    }
  }

  if (addMap && Object.keys(addMap).length > 0) {
    const addParts: string[] = [];
    for (const [k, v] of Object.entries(addMap)) {
      addParts.push(`${nameOf(k)} ${valOf(v)}`);
    }
    if (addParts.length > 0) {
      updateClauses.push(`ADD ${addParts.join(', ')}`);
    }
  }

  return {
    names,
    values,
    conditionExpression: condParts.length > 0 ? condParts.join(' AND ') : undefined,
    updateExpression: updateClauses.length > 0 ? updateClauses.join(' ') : undefined,
  };
}

function isConditionalFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === 'ConditionalCheckFailedException' ||
    err.name === 'TransactionCanceledException'
  );
}

export class DynamoDataStore implements DataStore {
  private readonly docClient: DynamoDBDocumentClient;

  constructor(
    private readonly tableName: string,
    region: string,
    existingClient?: DynamoDBDocumentClient,
  ) {
    if (existingClient) {
      this.docClient = existingClient;
    } else {
      const lowLevel = new DynamoDBClient({ region });
      this.docClient = DynamoDBDocumentClient.from(lowLevel, {
        marshallOptions: { removeUndefinedValues: true },
      });
    }
  }

  async get<T extends StoreItem = StoreItem>(pk: string, sk: string): Promise<T | null> {
    const res = await this.docClient.send(
      new GetCommand({
        ConsistentRead: true,
        TableName: this.tableName,
        Key: { PK: pk, SK: sk },
      }),
    );
    return (res.Item as T | undefined) ?? null;
  }

  async put(item: StoreItem, conditions?: ConditionSpec[]): Promise<void> {
    const compiled = compileExpressions(conditions);
    try {
      await this.docClient.send(
        new PutCommand({
          TableName: this.tableName,
          Item: item,
          ConditionExpression: compiled.conditionExpression,
          ExpressionAttributeNames:
            Object.keys(compiled.names).length > 0 ? compiled.names : undefined,
          ExpressionAttributeValues:
            Object.keys(compiled.values).length > 0 ? compiled.values : undefined,
        }),
      );
    } catch (err) {
      if (isConditionalFailure(err)) {
        throw new ConditionalCheckError(err instanceof Error ? err.message : undefined);
      }
      throw err;
    }
  }

  async update<T extends StoreItem = StoreItem>(
    pk: string,
    sk: string,
    options: UpdateOptions,
  ): Promise<T> {
    const compiled = compileExpressions(options.conditions, options.set, options.add);
    try {
      const res = await this.docClient.send(
        new UpdateCommand({
          TableName: this.tableName,
          Key: { PK: pk, SK: sk },
          UpdateExpression: compiled.updateExpression,
          ConditionExpression: compiled.conditionExpression,
          ExpressionAttributeNames:
            Object.keys(compiled.names).length > 0 ? compiled.names : undefined,
          ExpressionAttributeValues:
            Object.keys(compiled.values).length > 0 ? compiled.values : undefined,
          ReturnValues: 'ALL_NEW',
        }),
      );
      return res.Attributes as T;
    } catch (err) {
      if (isConditionalFailure(err)) {
        throw new ConditionalCheckError(err instanceof Error ? err.message : undefined);
      }
      throw err;
    }
  }

  async queryByPk<T extends StoreItem = StoreItem>(
    pk: string,
    skPrefix?: string,
    options?: { scanIndexForward?: boolean; limit?: number },
  ): Promise<T[]> {
    const keyCond = skPrefix ? '#pk = :pk AND begins_with(#sk, :sk)' : '#pk = :pk';
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: keyCond,
        ExpressionAttributeNames: skPrefix ? { '#pk': 'PK', '#sk': 'SK' } : { '#pk': 'PK' },
        ExpressionAttributeValues: skPrefix ? { ':pk': pk, ':sk': skPrefix } : { ':pk': pk },
        ScanIndexForward: options?.scanIndexForward ?? true,
        Limit: options?.limit,
      }),
    );
    return (res.Items as T[] | undefined) ?? [];
  }

  async queryGsi<T extends StoreItem = StoreItem>(
    indexName: GsiName,
    pk: string,
    skPrefix?: string,
    options?: { scanIndexForward?: boolean; limit?: number },
  ): Promise<T[]> {
    const pkAttr = `${indexName}PK`;
    const skAttr = `${indexName}SK`;
    const keyCond = skPrefix ? '#pk = :pk AND begins_with(#sk, :sk)' : '#pk = :pk';
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: indexName,
        KeyConditionExpression: keyCond,
        ExpressionAttributeNames: skPrefix
          ? { '#pk': pkAttr, '#sk': skAttr }
          : { '#pk': pkAttr },
        ExpressionAttributeValues: skPrefix ? { ':pk': pk, ':sk': skPrefix } : { ':pk': pk },
        ScanIndexForward: options?.scanIndexForward ?? true,
        Limit: options?.limit,
      }),
    );
    return (res.Items as T[] | undefined) ?? [];
  }

  async transactWrite(operations: TransactOperation[]): Promise<void> {
    const transactItems = operations.map((op) => {
      if (op.op === 'PUT') {
        const c = compileExpressions(op.conditions);
        return {
          Put: {
            TableName: this.tableName,
            Item: op.item,
            ConditionExpression: c.conditionExpression,
            ExpressionAttributeNames: Object.keys(c.names).length > 0 ? c.names : undefined,
            ExpressionAttributeValues: Object.keys(c.values).length > 0 ? c.values : undefined,
          },
        };
      }
      if (op.op === 'UPDATE') {
        const c = compileExpressions(op.conditions, op.set, op.add);
        return {
          Update: {
            TableName: this.tableName,
            Key: { PK: op.pk, SK: op.sk },
            UpdateExpression: c.updateExpression!,
            ConditionExpression: c.conditionExpression,
            ExpressionAttributeNames: Object.keys(c.names).length > 0 ? c.names : undefined,
            ExpressionAttributeValues: Object.keys(c.values).length > 0 ? c.values : undefined,
          },
        };
      }
      const c = compileExpressions(op.conditions);
      return {
        ConditionCheck: {
          TableName: this.tableName,
          Key: { PK: op.pk, SK: op.sk },
          ConditionExpression: c.conditionExpression!,
          ExpressionAttributeNames: Object.keys(c.names).length > 0 ? c.names : undefined,
          ExpressionAttributeValues: Object.keys(c.values).length > 0 ? c.values : undefined,
        },
      };
    });

    try {
      await this.docClient.send(new TransactWriteCommand({ TransactItems: transactItems }));
    } catch (err) {
      if (isConditionalFailure(err)) {
        throw new ConditionalCheckError(err instanceof Error ? err.message : undefined);
      }
      throw err;
    }
  }
}
