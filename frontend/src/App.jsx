// Which page to show for each URL.

import { Navigate, Route, Routes } from "react-router";
import HomePage from "./pages/HomePage.jsx";
import RoomPage from "./pages/RoomPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/room/:roomId" element={<RoomPage />} />
      {/* Any other address goes back to the home page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
