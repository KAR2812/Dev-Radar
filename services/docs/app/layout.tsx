import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
    title: 'DevRadar Documentation',
    description: 'Real-Time CI/CD Monitoring Suite',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <div className="min-h-screen flex flex-col">
                    <header className="border-b">
                        <div className="max-w-7xl mx-auto px-6 py-4">
                            <div className="flex items-center gap-3">
                                <BookOpen className="text-primary-600" />
                                <h1 className="text-xl font-bold">DevRadar Docs</h1>
                            </div>
                        </div>
                    </header>

                    <div className="flex-1 flex">
                        <aside className="w-64 border-r p-6">
                            <nav className="space-y-6">
                                <div>
                                    <h3 className="text-sm font-semibold text-gray-900 mb-2">Getting Started</h3>
                                    <ul className="space-y-1">
                                        <li><Link href="/docs/getting-started" className="text-sm text-gray-600 hover:text-primary-600">Quick Start</Link></li>
                                        <li><Link href="/docs/getting-started/installation" className="text-sm text-gray-600 hover:text-primary-600">Installation</Link></li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="text-sm font-semibold text-gray-900 mb-2">CI Providers</h3>
                                    <ul className="space-y-1">
                                        <li><Link href="/docs/ci-providers/github" className="text-sm text-gray-600 hover:text-primary-600">GitHub</Link></li>
                                        <li><Link href="/docs/ci-providers/gitlab" className="text-sm text-gray-600 hover:text-primary-600">GitLab</Link></li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="text-sm font-semibold text-gray-900 mb-2">API Reference</h3>
                                    <ul className="space-y-1">
                                        <li><Link href="/docs/api/rest" className="text-sm text-gray-600 hover:text-primary-600">REST API</Link></li>
                                        <li><Link href="/docs/api/websocket" className="text-sm text-gray-600 hover:text-primary-600">WebSocket</Link></li>
                                    </ul>
                                </div>
                            </nav>
                        </aside>

                        <main className="flex-1 p-10">
                            {children}
                        </main>
                    </div>

                    <footer className="border-t py-6">
                        <div className="max-w-7xl mx-auto px-6 text-center text-sm text-gray-500">
                            DevRadar - Real-Time CI/CD Monitoring Suite
                        </div>
                    </footer>
                </div>
            </body>
        </html>
    )
}
