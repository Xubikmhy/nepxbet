async function testRegister() {
  const payload = {
    username: 'testu' + Math.floor(Math.random() * 10000),
    email: 'test' + Math.floor(Math.random() * 10000) + '@example.com',
    password: 'password123'
  };

  console.log('\n--- Test 1: New Registration ---');
  console.log('Payload:', payload);

  try {
    const res1 = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    console.log('Status 1:', res1.status);
    console.log('Response 1:', await res1.json());

    console.log('\n--- Test 2: Duplicate Registration ---');
    const res2 = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    console.log('Status 2:', res2.status);
    console.log('Response 2:', await res2.json());

  } catch (error) {
    console.error('Fetch Error:', error);
  }
}

testRegister();
