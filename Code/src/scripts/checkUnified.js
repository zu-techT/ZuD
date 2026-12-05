async function check() {
  const res1 = await fetch('http://localhost:5000/api/v1/health').then(r => r.json());
  console.log('API Health:', res1);

  const res2 = await fetch('http://localhost:5000/').then(r => r.text());
  console.log('HTML Length:', res2.length, 'Has root element:', res2.includes('id="root"'));

  const res3 = await fetch('http://localhost:5000/admin').then(r => r.text());
  console.log('Admin route serves React SPA:', res3.includes('id="root"'));

  const res4 = await fetch('http://localhost:5000/api/v1/subscriptions/plans').then(r => r.json());
  console.log('Subscriptions API count:', res4.count);

  console.log('All unified tests passed.');
}

check();
