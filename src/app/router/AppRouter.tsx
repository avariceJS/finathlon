import { useLayoutEffect } from 'react'
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router'

import { AccountPage } from '@/pages/account'
import {
  AdminCouncilPage,
  AdminDashboardPage,
  AdminDocumentsPage,
  AdminFaqsPage,
  AdminNewsPage,
  AdminNotificationsPage,
  AdminOlympiadProfilesPage,
  AdminOlympiadsPage,
  AdminPartnersPage,
  AdminProgramsPage,
  AdminSettingsPage,
  AdminStatsPage,
  AdminTimelinePage,
  AdminUsersPage,
  AdminQuestionBanksPage,
} from '@/pages/admin'
import { AuthPage, ResetPasswordPage } from '@/pages/auth'
import { DocumentsPage } from '@/pages/documents'
import { EventsPage } from '@/pages/events'
import {
  AboutPage,
  ParticipationPage,
  PreparationPage,
  ResultsPage,
} from '@/pages/guide/GuidePage'
import { HomePage } from '@/pages/home'
import { AdminDemoPage } from '@/pages/admin/demo-test/AdminDemoPage'
import { DemoTestPage } from '@/pages/demo-test/DemoTestPage'
import { NewsDetailPage, NewsListPage } from '@/pages/news'
import { PartnersPage } from '@/pages/partners'
import { RegistrationPage } from '@/pages/registration'
import { TestingPage } from '@/pages/testing'
import { PrivacyPage, TermsPage } from '@/pages/legal'

import { AdminRoute, ProtectedRoute } from './guards'

export function AppRouter() {
  const { key, hash } = useLocation()
  const navigationType = useNavigationType()

  useLayoutEffect(() => {
    // Let history navigation and document section anchors restore their own position.
    if (navigationType === 'PUSH' && !hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [key, hash, navigationType])

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/demo-test" element={<DemoTestPage />} />

      <Route path="/news" element={<NewsListPage />} />
      <Route path="/news/:slug" element={<NewsDetailPage />} />

      <Route path="/events" element={<EventsPage />} />
      <Route path="/events/:slug" element={<EventsPage />} />

      <Route path="/about" element={<AboutPage />} />
      <Route path="/how-to-participate" element={<ParticipationPage />} />
      <Route path="/preparation" element={<PreparationPage />} />
      <Route path="/results" element={<ResultsPage />} />

      <Route path="/partners" element={<PartnersPage />} />

      <Route path="/documents" element={<DocumentsPage />} />

      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />

      <Route path="/registration" element={<RegistrationPage />} />
      <Route
        path="/testing/:profileId"
        element={
          <ProtectedRoute>
            <TestingPage />
          </ProtectedRoute>
        }
      />

      <Route path="/auth" element={<AuthPage />} />
      <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

      <Route
        path="/account"
        element={<Navigate to="/account/personal" replace />}
      />

      <Route
        path="/account/:section"
        element={
          <ProtectedRoute>
            <AccountPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminDashboardPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/news"
        element={
          <AdminRoute>
            <AdminNewsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/programs"
        element={
          <AdminRoute>
            <AdminProgramsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/olympiads"
        element={
          <AdminRoute>
            <AdminOlympiadsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/olympiad-profiles"
        element={
          <AdminRoute>
            <AdminOlympiadProfilesPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/demo-test/:section?"
        element={
          <AdminRoute>
            <AdminDemoPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/question-banks"
        element={
          <AdminRoute>
            <AdminQuestionBanksPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/partners"
        element={
          <AdminRoute>
            <AdminPartnersPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/council"
        element={
          <AdminRoute>
            <AdminCouncilPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/documents"
        element={
          <AdminRoute>
            <AdminDocumentsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/faqs"
        element={
          <AdminRoute>
            <AdminFaqsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/timeline"
        element={
          <AdminRoute>
            <AdminTimelinePage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/stats"
        element={
          <AdminRoute>
            <AdminStatsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <AdminRoute>
            <AdminNotificationsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <AdminRoute>
            <AdminUsersPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <AdminRoute>
            <AdminSettingsPage />
          </AdminRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
