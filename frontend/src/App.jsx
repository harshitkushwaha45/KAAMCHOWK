import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CategoryDetailPage } from './pages/CategoryDetailPage';
import { CustomerAuthPage } from './pages/CustomerAuthPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, HowItWorksPage, PrivacyPage, TermsPage } from './pages/InfoPages';
import { ManufacturingRfqPage } from './pages/ManufacturingRfqPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { WorkerPortalPage } from './pages/WorkerPortalPage';
import { WorkerProfilePage } from './pages/WorkerProfilePage';
import { WorkerRegisterPage } from './pages/WorkerRegisterPage';

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Layout>
          <Routes>
            {/* Public Pages */}
            <Route path="/" element={<HomePage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/categories/:slug" element={<CategoryDetailPage />} />
            <Route path="/search" element={<SearchResultsPage />} />
            <Route path="/workers/:id" element={<WorkerProfilePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/login" element={<CustomerAuthPage />} />
            <Route path="/register" element={<CustomerAuthPage />} />

            {/* Expansion Modules */}
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/new" element={<ProjectsPage openFormInitially />} />
            <Route path="/rfq" element={<ManufacturingRfqPage />} />
            <Route path="/rfq/new" element={<ManufacturingRfqPage openFormInitially />} />

            {/* Worker Pages */}
            <Route path="/worker/register" element={<WorkerRegisterPage />} />
            <Route path="/worker/manage" element={<WorkerPortalPage />} />

            {/* Customer Pages */}
            <Route path="/customer/dashboard" element={<CustomerDashboardPage />} />
            <Route path="/customer/profile" element={<CustomerDashboardPage />} />
            <Route path="/customer/favourites" element={<CustomerDashboardPage />} />
            <Route path="/customer/recent" element={<CustomerDashboardPage />} />
            <Route path="/customer/history" element={<CustomerDashboardPage />} />
            <Route path="/customer/feedback" element={<CustomerDashboardPage />} />

            {/* Admin Pages */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/workers" element={<AdminDashboardPage />} />
            <Route path="/admin/customers" element={<AdminDashboardPage />} />
            <Route path="/admin/categories" element={<AdminDashboardPage />} />
            <Route path="/admin/locations" element={<AdminDashboardPage />} />
            <Route path="/admin/verifications" element={<AdminDashboardPage />} />
            <Route path="/admin/reviews" element={<AdminDashboardPage />} />
            <Route path="/admin/reports" element={<AdminDashboardPage />} />
            <Route path="/admin/analytics" element={<AdminDashboardPage />} />
            <Route path="/admin/settings" element={<AdminDashboardPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </LanguageProvider>
  );
}
