import React, { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom'
import { useLanguage } from './i18n'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import RequireRole from './components/auth/RequireRole'

const Home = React.lazy(() => import('./pages/public/Home'))
const Search = React.lazy(() => import('./pages/public/Search'))
const BusinessDetail = React.lazy(() => import('./pages/public/BusinessDetail'))
const NotFound = React.lazy(() => import('./pages/public/NotFound'))
const Verification = React.lazy(() => import('./pages/public/Verification'))
const Privacy = React.lazy(() => import('./pages/public/Privacy'))
const About = React.lazy(() => import('./pages/public/About'))
const Services = React.lazy(() => import('./pages/public/Services'))
const AgentDashboard = React.lazy(() => import('./pages/agent/AgentDashboard'))
const OwnerDashboard = React.lazy(() => import('./pages/owner/OwnerDashboard'))
const BusinessForm = React.lazy(() => import('./pages/owner/BusinessForm'))
const Signup = React.lazy(() => import('./pages/auth/Signup'))
const Login = React.lazy(() => import('./pages/auth/Login'))
const ForgotPassword = React.lazy(() => import('./pages/auth/ForgotPassword'))
const ResetPassword = React.lazy(() => import('./pages/auth/ResetPassword'))
const AdminDashboard = React.lazy(() => import('./pages/admin/AdminDashboard'))
const AdminAgents = React.lazy(() => import('./pages/admin/AdminAgents'))
const AdminSettings = React.lazy(() => import('./pages/admin/AdminSettings'))
const BusinessApprovals = React.lazy(() => import('./pages/admin/BusinessApprovals'))

// Every new page starts at the top (otherwise it keeps the old scroll position)
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// Screen readers and search engines need the right language on <html>
function HtmlLang() {
  const { language } = useLanguage()
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])
  return null
}

// /category/3 is the same as /search?category=3
function CategoryRedirect() {
  const { categoryId } = useParams()
  return <Navigate to={`/search?category=${encodeURIComponent(categoryId)}`} replace />
}

function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />

      <main className="flex-1 px-4 py-4 sm:px-6 lg:px-8">
        {children}
      </main>

      <Footer />
    </div>
  )
}

function App() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
        </div>
      }
    >
      <ScrollToTop />
      <HtmlLang />
      <Routes>
        {/* Public */}
        <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
        <Route path="/search" element={<PublicLayout><Search /></PublicLayout>} />
        <Route path="/category/:categoryId" element={<CategoryRedirect />} />
        <Route path="/business/:id" element={<PublicLayout><BusinessDetail /></PublicLayout>} />
        <Route path="/verification" element={<PublicLayout><Verification /></PublicLayout>} />
        <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
        <Route path="/services" element={<PublicLayout><Services /></PublicLayout>} />
        <Route path="/privacy" element={<PublicLayout><Privacy /></PublicLayout>} />

        {/* Login / sign up */}
        <Route path="/signup" element={<PublicLayout><Signup /></PublicLayout>} />
        <Route path="/login" element={<PublicLayout><Login /></PublicLayout>} />
        <Route path="/forgot-password" element={<PublicLayout><ForgotPassword /></PublicLayout>} />
        <Route path="/reset-password" element={<PublicLayout><ResetPassword /></PublicLayout>} />

        {/* Owner dashboard (Phase 3) and agent dashboard (Phase 4) */}
        <Route
          path="/owner"
          element={<PublicLayout><RequireRole roles={['owner', 'admin']}><OwnerDashboard /></RequireRole></PublicLayout>}
        />
        <Route
          path="/owner/new"
          element={<PublicLayout><RequireRole roles={['owner', 'admin']}><BusinessForm /></RequireRole></PublicLayout>}
        />
        <Route
          path="/owner/edit/:id"
          element={<PublicLayout><RequireRole roles={['owner', 'admin']}><BusinessForm /></RequireRole></PublicLayout>}
        />
        <Route
          path="/agent"
          element={<PublicLayout><RequireRole roles={['agent']}><AgentDashboard /></RequireRole></PublicLayout>}
        />
        <Route
          path="/agent/new"
          element={<PublicLayout><RequireRole roles={['agent']}><BusinessForm /></RequireRole></PublicLayout>}
        />
        <Route
          path="/agent/edit/:id"
          element={<PublicLayout><RequireRole roles={['agent']}><BusinessForm /></RequireRole></PublicLayout>}
        />

        {/* Admin (RequireRole hides the pages; the database refuses everyone who is not admin) */}
        <Route path="/admin" element={<PublicLayout><RequireRole roles={['admin']}><AdminDashboard /></RequireRole></PublicLayout>} />
        <Route
          path="/admin/business-approvals"
          element={<PublicLayout><RequireRole roles={['admin']}><BusinessApprovals /></RequireRole></PublicLayout>}
        />
        <Route path="/admin/agents" element={<PublicLayout><RequireRole roles={['admin']}><AdminAgents /></RequireRole></PublicLayout>} />
        <Route path="/admin/settings" element={<PublicLayout><RequireRole roles={['admin']}><AdminSettings /></RequireRole></PublicLayout>} />
        <Route path="/admin/edit/:id" element={<PublicLayout><RequireRole roles={['admin']}><BusinessForm /></RequireRole></PublicLayout>} />

        {/* Anything else */}
        <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
      </Routes>
    </React.Suspense>
  )
}

export default App
