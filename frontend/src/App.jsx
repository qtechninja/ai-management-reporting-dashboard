import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import { ToastProvider } from './components/ui/Toast';
import DashboardPage from './pages/DashboardPage';
import AIInsightsPage from './pages/AIInsightsPage';
import QueryBuilderPage from './pages/QueryBuilderPage';
import ReportsPage from './pages/ReportsPage';

export default function App() {
  return (
    <ToastProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/insights" element={<AIInsightsPage />} />
          <Route path="/query" element={<QueryBuilderPage />} />
          <Route path="/reports" element={<ReportsPage />} />
        </Routes>
      </Layout>
    </ToastProvider>
  );
}
