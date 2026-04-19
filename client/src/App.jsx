import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import ChatPage from './pages/ChatPage';
import NetworkVisualizer from './pages/NetworkVisualizer';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/visualizer" element={<NetworkVisualizer />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
