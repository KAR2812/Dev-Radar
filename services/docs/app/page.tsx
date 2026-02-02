import Link from 'next/link'
import { ArrowRight, Zap, Shield, TrendingUp } from 'lucide-react'

export default function HomePage() {
    return (
        <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
                <h1 className="text-5xl font-bold mb-4">DevRadar Documentation</h1>
                <p className="text-xl text-gray-600 mb-8">
                    Real-Time CI/CD Monitoring Suite - Production-Ready Observability
                </p>
                <div className="flex gap-4 justify-center">
                    <Link
                        href="/docs/getting-started"
                        className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 inline-flex items-center gap-2"
                    >
                        Get Started <ArrowRight size={16} />
                    </Link>
                    <Link
                        href="/docs/api/rest"
                        className="border border-gray-300 px-6 py-3 rounded-lg hover:border-primary-600 hover:text-primary-600"
                    >
                        API Reference
                    </Link>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-8 mb-16">
                <div className="border rounded-lg p-6">
                    <Zap className="text-primary-600 mb-4" size={32} />
                    <h3 className="text-lg font-semibold mb-2">Real-Time Monitoring</h3>
                    <p className="text-gray-600 text-sm">
                        WebSocket-based live updates for builds, jobs, and deployments across GitHub and GitLab.
                    </p>
                </div>

                <div className="border rounded-lg p-6">
                    <TrendingUp className="text-primary-600 mb-4" size={32} />
                    <h3 className="text-lg font-semibold mb-2">Flaky Test Detection</h3>
                    <p className="text-gray-600 text-sm">
                        ML-powered algorithm to identify and track intermittent test failures automatically.
                    </p>
                </div>

                <div className="border rounded-lg p-6">
                    <Shield className="text-primary-600 mb-4" size={32} />
                    <h3 className="text-lg font-semibold mb-2">Security Scanning</h3>
                    <p className="text-gray-600 text-sm">
                        Integrated Bandit, Safety, and Flake8 for comprehensive vulnerability detection.
                    </p>
                </div>
            </div>

            <div className="prose max-w-none">
                <h2>Quick Links</h2>

                <h3>Getting Started</h3>
                <ul>
                    <li><Link href="/docs/getting-started">Quick Start Guide</Link></li>
                    <li><Link href="/docs/getting-started/installation">Installation Instructions</Link></li>
                </ul>

                <h3>CI Provider Setup</h3>
                <ul>
                    <li><Link href="/docs/ci-providers/github">GitHub Webhooks</Link></li>
                    <li><Link href="/docs/ci-providers/gitlab">GitLab Webhooks</Link></li>
                </ul>

                <h3>API Documentation</h3>
                <ul>
                    <li><Link href="/docs/api/rest">REST API Reference</Link></li>
                    <li><Link href="/docs/api/websocket">WebSocket Events</Link></li>
                </ul>
            </div>
        </div>
    )
}
