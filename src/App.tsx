import { Navigate, Route, Routes } from "react-router";
import { Home } from "./home/Home";
import { Vision } from "./vision/Vision";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/vision" element={<Vision />} />
      <Route path="/vision/" element={<Vision />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
