# Electric Bug: `offset=-1` Not Returning Existing Data

**NOTE**: This reproduction folder demonstrates the issue found during LiveStore testing. The Electric container may have issues starting in isolation - the bug was confirmed in the LiveStore test environment.

## Issue Description

ElectricSQL's HTTP API is not returning existing data when requesting with `offset=-1`, contrary to what the documentation states. The documentation says:

> "When a shape is first requested, Electric queries Postgres for the data and populates the log by turning the query results into insert operations."

However, in practice, Electric returns an empty array even when there is existing data in the table.

## Expected Behavior

When making a GET request to `/v1/shape?table=test_table&offset=-1`, Electric should:
1. Query the PostgreSQL table for all existing rows
2. Convert those rows into insert operations in the shape log
3. Return them in the response

## Actual Behavior

Electric returns an empty array `[]` despite the table containing data.

## Steps to Reproduce

1. Install dependencies:
```bash
npm install
```

2. Start Docker containers (using dev2 context):
```bash
DOCKER_HOST=ssh://dev2 docker compose up -d
```

3. Wait for services to be ready (about 5 seconds)

4. Run the reproduction script:
```bash
node repro.js
```

## What the Script Does

1. Creates a test table in PostgreSQL
2. Inserts 3 rows of data
3. Verifies the data exists in PostgreSQL (direct query)
4. Requests the data from Electric with `offset=-1`
5. Shows that Electric returns an empty array instead of the existing data

## Environment

- PostgreSQL 16 (Alpine)
- ElectricSQL latest
- Node.js with `postgres` client library

## Docker Context

This reproduction uses `dev2` as the Docker context. Make sure you have this context configured:
```bash
docker context use dev2
```

## Key Files

- `docker-compose.yml` - Sets up Postgres and Electric
- `repro.js` - The reproduction script
- `package.json` - Dependencies

## Workaround

Currently, there's no known workaround. Electric only seems to capture and return changes that occur AFTER the shape is established, not existing data.

## Related Issues

This issue was discovered while implementing a sync provider for LiveStore using ElectricSQL. The test "can pull with cursor" fails because Electric doesn't return data that was inserted before the shape was requested.