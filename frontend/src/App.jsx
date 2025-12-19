import NavBar from "./components/NavBar";
import { Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Drafts from "./pages/Drafts";
import Props from "./pages/Props";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <>
      <NavBar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/drafts" element={<Drafts />} />
        <Route path="/props" element={<Props />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </>
  );
}