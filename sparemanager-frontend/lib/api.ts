// lib/api.ts
// Axios instance — attaches JWT token to every request,
// redirects to /login on 401, handles base URL from env.

import axios, { AxiosError } from 'axios'
import Cookies from 'js-cookie'

const TOKEN_KEY = 'smp_token'

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// ── Request interceptor: attach Bearer token ───────────────
api.interceptors.request.use((config) => {
  const token = Cookies.get(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Response interceptor: handle 401 globally ─────────────
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      Cookies.remove(TOKEN_KEY)
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// ── Auth helpers ───────────────────────────────────────────
export function setToken(token: string) {
  Cookies.set(TOKEN_KEY, token, {
    expires: 1,          // 1 day
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  })
}

export function getToken(): string | undefined {
  return Cookies.get(TOKEN_KEY)
}

export function removeToken() {
  Cookies.remove(TOKEN_KEY)
}

// ── Typed API calls ────────────────────────────────────────

export interface User {
  id: number
  username: string
  role: 'admin' | 'operator' | 'viewer'
  name?: string
  email?: string
  last_login?: string
}

export interface MasterItem {
  part_no: string
  spare_type: string
  description: string
  purpose: string
  make: string
  location: string
  unit_cost: number
  abc: 'A' | 'B' | 'C'
  vde: 'Vital' | 'Essential' | 'Desirable'
  crit_index: string
  score_stockout: number
  score_lead: number
  score_avail: number
  total_score: number
  min_level: number
  max_level: number
  qty: number
  is_low_stock: 0 | 1
  stock_value: number
  created_at: string
  updated_at: string
  created_by: string
}

export interface MasterStats {
  total_skus: number
  low_stock_count: number
  total_value: number
  critical_count: number
}

export interface Transaction {
  id: number
  part_no: string
  description?: string
  location?: string
  type: 'IN' | 'OUT' | 'INIT' | 'ADJUST'
  qty: number
  balance: number
  remarks: string
  created_by: string
  created_at: string
}

export interface Pagination {
  total: number
  page: number
  limit: number
  pages: number
}

// Auth
export const authApi = {
  login: (username: string, password: string) =>
    api.post<{ token: string; user: User }>('/api/auth/login', { username, password }),
  logout: () => api.post('/api/auth/logout'),
  me: () => api.get<{ user: User }>('/api/auth/me'),
  changePassword: (data: any) => api.put('/api/auth/change-password', data),
  forgotPassword: (email: string) => api.post('/api/auth/forgot-password', { email }),
  verifyOtp: (email: string, otp: string) => api.post<{ resetToken: string }>('/api/auth/verify-otp', { email, otp }),
  resetPassword: (data: any) => api.post('/api/auth/reset-password', data),
}

// Users (Admin)
export const usersApi = {
  list: () => api.get<{ users: User[] }>('/api/users'),
  create: (data: any) => api.post<{ user: User }>('/api/users', data),
  update: (id: number, data: any) => api.put<{ user: User }>(`/api/users/${id}`, data),
  delete: (id: number) => api.delete(`/api/users/${id}`),
}

// Master
export const masterApi = {
  list: (params?: Record<string, string>) =>
    api.get<{ items: MasterItem[]; stats: MasterStats }>('/api/master', { params }),
  get: (partNo: string) =>
    api.get<MasterItem>(`/api/master/${partNo}`),
  create: (data: Record<string, unknown>) =>
    api.post<MasterItem>('/api/master', data),
  update: (partNo: string, data: Record<string, unknown>) =>
    api.put<MasterItem>(`/api/master/${partNo}`, data),
  delete: (partNo: string) =>
    api.delete(`/api/master/${partNo}`),
  alerts: () =>
    api.get<{ alerts: MasterItem[]; count: number }>('/api/master/alerts'),
}

// Transactions
export const transactionApi = {
  create: (data: { partNo: string; type: 'IN' | 'OUT'; qty: number; remarks: string }) =>
    api.post<{ transaction: Transaction; item: MasterItem; alert: { lowStock: boolean; message: string } | null }>('/api/transactions', data),
  list: (params?: Record<string, string>) =>
    api.get<{ transactions: Transaction[]; pagination: Pagination }>('/api/transactions', { params }),
}

// Export
export const exportApi = {
  transactions: (params?: Record<string, string>) => {
    const url = new URL(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/export/transactions`)
    if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
    return url.toString()
  },
  master: () =>
    `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/export/master`,
}
