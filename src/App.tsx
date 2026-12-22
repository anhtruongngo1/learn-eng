import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { KnowledgePage } from './pages/KnowledgePage';
import { TenseDetailPage } from './pages/TenseDetailPage';
import { VocabularyPage } from './pages/VocabularyPage';
import { GenerateExercisePage } from './pages/GenerateExercisePage';
import { CreateExercisePage } from './pages/CreateExercisePage';
import { ExercisesPage } from './pages/ExercisesPage';
import { PracticePage } from './pages/PracticePage';
import { ExamsPage } from './pages/ExamsPage';
import { ExamTakePage } from './pages/ExamTakePage';
import { ListeningPage } from './pages/ListeningPage';
import { SpeakingPage } from './pages/SpeakingPage';
import { DailyChatPage } from './pages/DailyChatPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/knowledge" element={<KnowledgePage />} />
            <Route path="/knowledge/tense/:tenseId" element={<TenseDetailPage />} />
            <Route path="/vocabulary" element={<VocabularyPage />} />
            <Route path="/vocabulary/:topicId" element={<VocabularyPage />} />
            <Route path="/daily-chat" element={<DailyChatPage />} />
            <Route path="/listening" element={<ListeningPage />} />
            <Route path="/speaking" element={<SpeakingPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/exams" element={<ExamsPage />} />
            <Route path="/exams/:examId" element={<ExamTakePage />} />
            <Route path="/generate" element={<GenerateExercisePage />} />
            <Route path="/create" element={<CreateExercisePage />} />
            <Route path="/exercises" element={<ExercisesPage />} />
            <Route path="/practice/:id" element={<PracticePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
