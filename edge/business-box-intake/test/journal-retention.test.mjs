import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime} from '../src/azure-runtime.mjs';

const env = {
  BIB_TABLE_URL: 'https://example.table.core.windows.net',
  BIB_TABLE_NAME: 'BusinessBox',
  BIB_MANAGED_IDENTITY_CLIENT_ID: 'fb7596e3-5415-4499-90b3-19c2bbaa1336',
  BIB_MAIL_TENANT_ID: 'f7da8e0a-3ab6-4c05-876b-c462dc1e9658',
  BIB_MAIL_APP_CLIENT_ID: 'c119fcd1-fab8-46c2-a46a-3ac4e83e0afa'
};
const oldRecord = {
  partitionKey: 'business-box', rowKey: '8104e35a-8faa-4e50-af4a-254c96c223ae',
  createdAt: '2026-11-02T00:00:00.000Z', etag: 'W/"old"'
};

test('only expired journal rows are deleted, using conditional requests', async () => {
  const attempts = [];
  const otherOldRecord = {...oldRecord, rowKey: '315c8c31-2340-4e78-a30a-72c04bdac2fb'};
  class TableClient {
    async *listEntities({queryOptions}) {
      assert.equal(queryOptions.filter, "PartitionKey eq 'business-box' and createdAt lt '2026-11-03T00:00:00.000Z'");
      yield oldRecord;
      yield otherOldRecord;
      yield {...oldRecord, partitionKey: 'another-process'};
      yield {...oldRecord, createdAt: 'invalid'};
      yield {...oldRecord, createdAt: '2026-11-03T00:00:00.000Z'};
      yield {...oldRecord, etag: ''};
    }
    async deleteEntity(partitionKey, rowKey, options) {
      attempts.push({partitionKey, rowKey, ...options});
      if (rowKey === otherOldRecord.rowKey) throw Object.assign(new Error(), {statusCode: 412});
    }
  }
  const {journal} = await createRuntime(env, {
    loadModules: async () => [{ManagedIdentityCredential: class {}, ClientAssertionCredential: class {}}, {TableClient}]
  });
  assert.equal(await journal.expire(30, Date.parse('2026-12-03T00:00:00.000Z')), 1);
  assert.deepEqual(attempts, [oldRecord, otherOldRecord].map(({partitionKey, rowKey, etag}) => ({partitionKey, rowKey, etag})));
  await assert.rejects(journal.expire(0), /between 1 and 365 days/);
});
