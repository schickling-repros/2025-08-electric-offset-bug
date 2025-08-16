// Simple reproduction using the existing Electric instance on dev2:30000

const ELECTRIC_URL = 'http://dev2:30000/v1/shape';
const TABLE_NAME = 'repro_test_' + Date.now();

async function main() {
  console.log('=== Electric Bug: offset=-1 not returning existing data ===\n');
  console.log('This test assumes:');
  console.log('1. Electric is running on dev2:30000');
  console.log('2. A table exists with data in it\n');

  try {
    // Request data from Electric with offset=-1
    console.log(`Requesting data from Electric for table: ${TABLE_NAME}`);
    console.log(`URL: ${ELECTRIC_URL}?table=${TABLE_NAME}&offset=-1`);
    
    const url = `${ELECTRIC_URL}?table=${TABLE_NAME}&offset=-1`;
    const response = await fetch(url);
    
    if (!response.ok) {
      console.log(`Response status: ${response.status} ${response.statusText}`);
      const text = await response.text();
      console.log(`Response body: ${text}`);
      return;
    }
    
    const responseText = await response.text();
    const data = responseText ? JSON.parse(responseText) : [];
    
    console.log(`\nResponse status: ${response.status}`);
    console.log(`Response headers:`, {
      'electric-handle': response.headers.get('electric-handle'),
      'electric-offset': response.headers.get('electric-offset'),
      'content-type': response.headers.get('content-type'),
    });
    console.log(`Response data (first 500 chars): ${responseText.substring(0, 500)}`);
    console.log(`\nNumber of items returned: ${data.length}`);
    
    if (data.length === 0) {
      console.log('\n❌ Electric returned empty array for initial request with offset=-1');
      console.log('   According to docs, this should return existing data as insert operations.');
    } else {
      console.log('\n✓ Electric returned data:', data.length, 'items');
      
      // Show first item if available
      if (data[0]) {
        console.log('\nFirst item:', JSON.stringify(data[0], null, 2));
      }
    }

  } catch (error) {
    console.error('Error:', error.message);
    if (error.cause) {
      console.error('Cause:', error.cause.message);
    }
  }
}

main().catch(console.error);