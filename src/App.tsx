import { BrowserRouter, Route, Routes } from "react-router-dom";
import FunnelApp from "./pages/FunnelApp";
import SuperAdmin3x from "./pages/SuperAdmin3x";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<FunnelApp />} />
        <Route path="/3x" element={<SuperAdmin3x />} />
      </Routes>
    </BrowserRouter>
  );
}
