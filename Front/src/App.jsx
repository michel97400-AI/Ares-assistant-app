import { BrowserRouter, Routes, Route } from "react-router-dom";
import Accueil from "./pages/Page_Accueil";
import Chat from "./pages/Page_Chat";
import OSINT from "./pages/Page_OSINT";
import Connection from "./pages/Page_Connection";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Accueil />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/osint" element={<OSINT />} />
        <Route path="/connection" element={<Connection />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;