import { useEffect, useState } from 'react';
import axios from 'axios';

function App() {
  const [status, setStatus] = useState('Vérification...');

  useEffect(() => {
    axios
      .get(`${import.meta.env.VITE_API_URL}/health`)
      .then((res) => setStatus(`API : ${res.data.status}`))
      .catch(() => setStatus('API injoignable'));
  }, []);

  return <h1>{status}</h1>;
}

export default App;