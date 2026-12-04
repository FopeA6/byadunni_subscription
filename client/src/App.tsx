import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Account } from "./pages/Account";
import { Home } from "./pages/Home";
import { Lessons } from "./pages/Lessons";
import { Membership } from "./pages/Membership";
import { TutorialPage } from "./pages/TutorialPage";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="tutorials/:id" element={<TutorialPage />} />
        <Route path="membership" element={<Membership />} />
        <Route path="lessons" element={<Lessons />} />
        <Route path="account" element={<Account />} />
      </Route>
    </Routes>
  );
}
