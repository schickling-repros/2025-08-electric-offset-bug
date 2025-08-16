# Investigation Findings: Electric Not Returning Existing Data

## Summary

ElectricSQL is not returning existing data when requesting a shape with `offset=-1`, even though the documentation states it should query PostgreSQL and return all existing rows as insert operations.

## Evidence from LiveStore Testing

### Test Environment
- Electric running as part of LiveStore sync provider tests
- PostgreSQL 16 with logical replication enabled
- Test creates table, inserts data, then requests via Electric API

### Observed Behavior

1. **Data Successfully Inserted in PostgreSQL**
   - Direct query shows data exists: `Table eventlog_6_test_store has 1 rows`
   - PostgreSQL insert completes successfully

2. **Electric Receives Changes via Replication**
   - Logs show: `Received relation "public"."eventlog_6_test_store"`
   - Logs show: `Received transaction 735 (1 changes) from Postgres at 0/194A8D0`
   - Electric IS receiving the changes through logical replication

3. **Electric Returns Empty Array**
   - Request: `GET /v1/shape?table=eventlog_6_test_store&offset=-1`
   - Response: `[]` (empty array)
   - Expected: Array with insert operations for existing rows

### Key Logs
```
electric-1  | 14:25:32.327 pid=<0.3301.0> [info] Received relation "public"."eventlog_6_test_store"
electric-1  | 14:25:32.333 pid=<0.3301.0> [info] Received transaction 735 (1 changes) from Postgres at 0/194A8D0
```

But when pulling with `offset=-1`:
```
Electric response for initial pull: []
```

## What the Documentation Says

From Electric's documentation:
> "When a shape is first requested, Electric queries Postgres for the data and populates the log by turning the query results into insert operations."

And:
> "The first request to a shape should set the offset parameter to -1. This indicates to Electric that you want to consume all of the data from the beginning of the Shape log."

## Root Cause Analysis

The issue appears to be that Electric:
1. **Does** receive changes through PostgreSQL logical replication
2. **Does NOT** perform a snapshot query of existing data when `offset=-1` is used
3. Only returns changes that occur AFTER the shape is established

This contradicts the documented behavior where Electric should query the table and return existing rows as insert operations.

## Impact

This makes Electric unsuitable for syncing existing data - it can only sync changes that occur after a client starts listening. This is a significant limitation for:
- Initial client synchronization
- New clients joining an existing system
- Testing scenarios where data exists before Electric connection

## Workaround Attempts

1. **Pre-creating table before insert** - No effect
2. **Waiting for replication to catch up** - No effect (even after 5+ seconds)
3. **Multiple pull attempts** - Still returns empty array

## Conclusion

This appears to be either:
1. A bug in Electric's implementation of the shape API
2. A misunderstanding of the documentation
3. A missing configuration or setup step

The behavior is consistent and reproducible: Electric does not return existing data with `offset=-1` despite the documentation stating it should.