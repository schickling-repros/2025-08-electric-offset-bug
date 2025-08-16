import postgres from 'postgres';

const sql = postgres({
  database: 'electric',
  user: 'postgres',
  password: 'password',
  host: 'dev2',
  port: 15432,
});

const TABLE_NAME = 'test_table';
const ELECTRIC_URL = 'http://dev2:13000/v1/shape';

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  console.log('=== Electric Bug Reproduction: offset=-1 not returning existing data ===\n');

  try {
    // Step 1: Create table
    console.log('1. Creating table...');
    await sql`
      CREATE TABLE IF NOT EXISTS ${sql(TABLE_NAME)} (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `;
    console.log('   ✓ Table created\n');

    // Step 2: Insert some data
    console.log('2. Inserting data into table...');
    await sql`
      INSERT INTO ${sql(TABLE_NAME)} (name) 
      VALUES ('Record 1'), ('Record 2'), ('Record 3')
    `;
    
    // Verify data is in database
    const rows = await sql`SELECT * FROM ${sql(TABLE_NAME)}`;
    console.log(`   ✓ Inserted ${rows.length} rows`);
    console.log('   Data in database:', rows, '\n');

    // Step 3: Wait for Electric to process the table
    console.log('3. Waiting for Electric to process changes...');
    await sleep(2000);
    console.log('   ✓ Waited 2 seconds\n');

    // Step 4: Request data from Electric with offset=-1
    console.log('4. Requesting data from Electric with offset=-1...');
    const url = `${ELECTRIC_URL}?table=${TABLE_NAME}&offset=-1`;
    console.log(`   URL: ${url}`);
    
    const response = await fetch(url);
    const responseText = await response.text();
    const data = responseText ? JSON.parse(responseText) : [];
    
    console.log(`   Response status: ${response.status}`);
    console.log(`   Response headers:`, Object.fromEntries(response.headers.entries()));
    console.log(`   Response data: ${responseText}\n`);

    // Step 5: Analyze results
    console.log('5. Analysis:');
    console.log(`   - Rows in database: ${rows.length}`);
    console.log(`   - Items from Electric: ${data.length}`);
    
    if (data.length === 0 && rows.length > 0) {
      console.log('\n❌ BUG CONFIRMED: Electric returned empty array despite existing data in table!');
      console.log('   According to Electric docs, offset=-1 should return all existing rows.');
      console.log('   Expected: Array with 3 insert operations');
      console.log('   Actual: Empty array []');
    } else if (data.length === rows.length) {
      console.log('\n✓ Working correctly: Electric returned existing data');
    } else {
      console.log(`\n⚠️  Unexpected: Electric returned ${data.length} items, database has ${rows.length} rows`);
    }

    // Step 6: Try inserting more data and pulling again
    console.log('\n6. Testing if Electric captures new changes...');
    await sql`INSERT INTO ${sql(TABLE_NAME)} (name) VALUES ('Record 4')`;
    console.log('   ✓ Inserted new record\n');
    
    await sleep(1000);
    
    console.log('7. Requesting data again with offset=-1...');
    const response2 = await fetch(url);
    const data2 = response2.ok ? await response2.json() : [];
    console.log(`   Response: ${JSON.stringify(data2).substring(0, 100)}...`);
    console.log(`   Items from Electric: ${data2.length}`);
    
    const newRowCount = await sql`SELECT COUNT(*) FROM ${sql(TABLE_NAME)}`;
    console.log(`   Total rows in database: ${newRowCount[0].count}`);

    // Clean up
    console.log('\n8. Cleaning up...');
    await sql`DROP TABLE IF EXISTS ${sql(TABLE_NAME)}`;
    console.log('   ✓ Table dropped');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await sql.end();
  }
}

// Run the reproduction
main().catch(console.error);