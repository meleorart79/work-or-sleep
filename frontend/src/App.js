import "@/index.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Parcours from "@/pages/Parcours";
import NotionPage from "@/pages/NotionPage";
import ErrorNotebook from "@/pages/ErrorNotebook";
import Exam from "@/pages/Exam";
import Session from "@/pages/Session";
import Calendar from "@/pages/Calendar";
import Pomodoro from "@/pages/Pomodoro";
import Settings from "@/pages/Settings";
import { PomodoroProvider } from "@/contexts/PomodoroContext";

function App() {
    return (
        <BrowserRouter>
            <PomodoroProvider>
                <Layout>
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/parcours" element={<Parcours />} />
                        <Route path="/seance" element={<Session />} />
                        <Route path="/notion/:id" element={<NotionPage />} />
                        <Route path="/carnet" element={<ErrorNotebook />} />
                        <Route path="/examen" element={<Exam />} />
                        <Route path="/calendrier" element={<Calendar />} />
                        <Route path="/pomodoro" element={<Pomodoro />} />
                        <Route path="/reglages" element={<Settings />} />
                    </Routes>
                </Layout>
                <Toaster theme="dark" position="top-right" />
            </PomodoroProvider>
        </BrowserRouter>
    );
}

export default App;