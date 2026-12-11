export type Language = 'uz' | 'ru' | 'en'
export type Theme = 'system' | 'light' | 'dark'

export type Me = {
  id: number
  full_name: string
  is_superuser: boolean
  language: Language
  theme: Theme
  referral_link: string
  referral_count: number
}

export type Page<T> = { items: T[]; total: number; page: number; size: number }

export type Category = { id: number; name: string }

// ---------- Author ----------
export type Visibility = 'link' | 'public'

export type QuizFields = {
  id: number
  code: string
  title: string
  description: string
  category_id: number | null
  visibility: Visibility
  status: 'draft' | 'published'
  is_hidden: boolean
}

export type MyQuiz = QuizFields & { question_count: number; share_url: string }

export type QuestionOption = {
  text: string
  image_id: number | null
  image: string | null
  is_correct: boolean
}

export type Question = {
  id: number
  text: string
  image_id: number | null
  image: string | null
  options: (QuestionOption & { id: number })[]
  problems: string[]
}

export type QuizDetail = MyQuiz & { questions: Question[] }

export type UploadedFile = { id: number; path: string }

// ---------- Everyone ----------
export type QuizCard = {
  id: number
  code: string
  title: string
  description: string
  category: Category | null
  question_count: number
  rating_avg: number | null
  rating_count: number
  share_url: string
  author_name: string | null
  is_mine: boolean
}

// ---------- Attempts ----------
export type Answers = Record<string, number[]>

type AttemptOption = { id: number; text: string; image: string | null }

export type AttemptQuestion<O = AttemptOption> = {
  id: number
  text: string
  image: string | null
  multiple: boolean
  options: O[]
}

export type AttemptInProgress = {
  id: number
  status: 'in_progress'
  quiz_title: string
  questions: AttemptQuestion[]
  answers: Answers
}

export type AttemptResult = {
  id: number
  status: 'finished'
  quiz_title: string
  questions: AttemptQuestion<AttemptOption & { is_correct: boolean }>[]
  answers: Answers
  total: number
  correct_count: number
  percent: number
  grade: number
  quiz: {
    id: number
    code: string
    share_url: string
    can_rate: boolean
    my_rating: number | null
  } | null
}

export type Attempt = AttemptInProgress | AttemptResult

export type HistoryItem = {
  id: number
  status: 'in_progress' | 'finished'
  quiz_title: string
  total: number
  correct_count: number | null
  percent: number | null
  grade: number | null
  created_at: string
}

// ---------- Content ----------
export type ContentKind = 'guide' | 'terms' | 'privacy'
export type ContentPage = { id: number; title: string; body: string }
export type Translations = Record<Language, string>
export type AdminPage = {
  id: number
  kind: ContentKind
  position: number
  title: Translations
  body: Translations
}
