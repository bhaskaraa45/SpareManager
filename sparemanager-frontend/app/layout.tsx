// app/layout.tsx
import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/lib/auth-context'
import { Toaster } from 'react-hot-toast'

export const metadata: Metadata = {
  title: 'SpareManager Pro',
  description: 'Maintenance Store Management System',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AuthProvider>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#13161d',
                color: '#e8eaf2',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '10px',
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: '13px',
              },
              success: { iconTheme: { primary: '#2dd4a0', secondary: '#13161d' } },
              error:   { iconTheme: { primary: '#f75f5f', secondary: '#13161d' } },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  )
}
