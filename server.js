require('dotenv').config();          // load .env variables
const app = require('./src/app');

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`CBT Quiz API running on http://localhost:${PORT}`);
});