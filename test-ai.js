const axios = require('axios');
async function test() {
  try {
    try {
      await axios.post('http://localhost:4000/api/auth/register', {
        username: 'aitestuser',
        email: 'aitest@example.com', 
        password: 'password123',
        name: 'AI Test User'
      });
    } catch (e) {
      // Ignore if user already exists
    }
    
    const loginRes = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'aitest@example.com', 
      password: 'password123'
    });
    const token = loginRes.data.token;
    
    console.log("Got token");
    const res = await axios.post('http://localhost:4000/api/ai/generate-comment', {
      postContent: 'Learning to code is so fun!'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(res.data);
  } catch (err) {
    if (err.response) {
      console.error(err.response.data);
    } else {
      console.error(err);
    }
  }
}
test();
