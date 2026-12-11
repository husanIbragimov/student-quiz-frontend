import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router'
import { createQueryClient, useMe } from './api/hooks'
import { Broken, ErrorBoundary } from './components/ErrorBoundary'
import { Async, Loading } from './components/ui'
import { Admin } from './pages/Admin'
import { AttemptPage } from './pages/Attempt'
import { Global } from './pages/Global'
import { History } from './pages/History'
import { Layout } from './pages/Layout'
import { MyQuizzes } from './pages/MyQuizzes'
import { OpenInTelegram } from './pages/OpenInTelegram'
import { Profile } from './pages/Profile'
import { QuestionEdit } from './pages/QuestionEdit'
import { NewQuiz, QuizEdit } from './pages/QuizEdit'
import { QuizPage } from './pages/QuizPage'
import { startRoute } from './telegram/startParam'
import { initData, webApp } from './telegram/telegram'
import { useTheme } from './theme'
import './app.css'

// Its Markdown library does not run on old iPhones: apart, it cannot break the rest.
const Content = lazy(() => import('./pages/Content').then((page) => ({ default: page.Content })))

export default function App() {
  const [client] = useState(createQueryClient)
  if (!initData()) return <OpenInTelegram />
  return (
    <ErrorBoundary fallback={<Broken />}>
      <QueryClientProvider client={client}>
        <BrowserRouter basename="/dashbot">
          <SignedIn />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

function SignedIn() {
  const me = useMe()
  const { i18n } = useTranslation()
  const language = me.data?.language
  useTheme(me.data?.theme ?? 'system')
  useEffect(() => {
    if (!language) return
    void i18n.changeLanguage(language)
    document.documentElement.lang = language
  }, [language, i18n])

  return (
    <Async query={me}>
      {() => (
        <>
          <OpenLink />
          <AppRoutes />
        </>
      )}
    </Async>
  )
}

/** A shared link opens its quiz, with the home page behind it. */
function OpenLink() {
  const navigate = useNavigate()
  const [route] = useState(() => startRoute(webApp()?.initDataUnsafe.start_param))
  useEffect(() => {
    if (route === '/' || sessionStorage.getItem('opened') === route) return
    sessionStorage.setItem('opened', route) // reloading must not jump back to it
    navigate(route)
  }, [route, navigate])
  return null
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Global />} />
        <Route path="my" element={<MyQuizzes />} />
        <Route path="history" element={<History />} />
        <Route path="profile" element={<Profile />} />
        <Route path="q/:code" element={<QuizPage />} />
        <Route path="quizzes/new" element={<NewQuiz />} />
        <Route path="quizzes/:quizId" element={<QuizEdit />} />
        <Route path="quizzes/:quizId/questions/:questionId" element={<QuestionEdit />} />
        <Route path="attempts/:attemptId" element={<AttemptPage />} />
        <Route path="content/:kind" element={<ContentPage />} />
        <Route path="admin" element={<Admin />} />
        <Route path="*" element={<Global />} />
      </Route>
    </Routes>
  )
}

function ContentPage() {
  return (
    <ErrorBoundary fallback={<Broken />}>
      <Suspense fallback={<Loading />}>
        <Content />
      </Suspense>
    </ErrorBoundary>
  )
}
