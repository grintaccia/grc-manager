import { useState, useEffect, useRef, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/hooks/useAuth"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ShieldCheck } from "lucide-react"
import type { PublicSettings } from "@/types"

/* Google Identity Services types */
declare global {
    interface Window {
        google?: {
            accounts: {
                id: {
                    initialize: (config: any) => void
                    renderButton: (el: HTMLElement, opts: any) => void
                }
            }
        }
    }
}

export default function Login() {
    const [email, setEmail] = useState("admin@example.com")
    const [password, setPassword] = useState("admin123")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)
    const [googleClientId, setGoogleClientId] = useState<string | null>(null)

    const { login, fetchUser } = useAuth()
    const navigate = useNavigate()
    const googleBtnRef = useRef<HTMLDivElement>(null)

    /* ── Fetch public settings (Google Client ID) on mount ─────── */

    useEffect(() => {
        let cancelled = false
        api.get<PublicSettings>("/settings/public")
            .then((res) => {
                if (!cancelled && res.data.google_client_id) {
                    setGoogleClientId(res.data.google_client_id)
                }
            })
            .catch(() => {
                // Not critical — Google SSO will simply not appear
            })
        return () => { cancelled = true }
    }, [])

    /* ── Local email/password login ────────────────────────────── */

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError("")

        try {
            const formData = new FormData()
            formData.append('username', email)
            formData.append('password', password)

            const res = await api.post('/token', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            login(res.data.access_token)
            await fetchUser()
            navigate('/')
        } catch (err: any) {
            setError(err.response?.data?.detail || "Accesso non riuscito")
        } finally {
            setLoading(false)
        }
    }

    /* ── Google Sign-In callback ───────────────────────────────── */

    const handleGoogleCallback = useCallback(async (response: any) => {
        setLoading(true)
        setError("")
        try {
            const res = await api.post('/auth/google', {
                credential: response.credential,
            })
            login(res.data.access_token)
            await fetchUser()
            navigate('/')
        } catch (err: any) {
            setError(err.response?.data?.detail || "Accesso con Google non riuscito")
        } finally {
            setLoading(false)
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    /* ── Dynamically load Google Identity Services + init button ─ */

    useEffect(() => {
        if (!googleClientId || !googleBtnRef.current) return

        const tryInit = () => {
            if (!window.google?.accounts?.id || !googleBtnRef.current) return false
            window.google.accounts.id.initialize({
                client_id: googleClientId,
                callback: handleGoogleCallback,
            })
            window.google.accounts.id.renderButton(googleBtnRef.current, {
                theme: "outline",
                size: "large",
                width: "100%",
                text: "signin_with",
            })
            return true
        }

        // Check if GIS script is already loaded (e.g. SPA navigation back)
        if (tryInit()) return

        // Dynamically inject the GIS script
        const existingScript = document.querySelector(
            'script[src="https://accounts.google.com/gsi/client"]'
        )
        if (!existingScript) {
            const script = document.createElement("script")
            script.src = "https://accounts.google.com/gsi/client"
            script.async = true
            script.defer = true
            document.head.appendChild(script)
        }

        // Poll briefly until the SDK is available
        const interval = setInterval(() => {
            if (tryInit()) clearInterval(interval)
        }, 200)
        const timeout = setTimeout(() => clearInterval(interval), 5000)

        return () => {
            clearInterval(interval)
            clearTimeout(timeout)
        }
    }, [googleClientId, handleGoogleCallback])

    /* ── Render ────────────────────────────────────────────────── */

    return (
        <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-background">
            <Card className="w-full max-w-sm">
                <CardHeader className="text-center">
                    <div className="flex justify-center mb-4">
                        <ShieldCheck className="h-12 w-12 text-primary" />
                    </div>
                    <CardTitle className="text-2xl">GRC Manager</CardTitle>
                    <CardDescription>Accedi al tuo ISMS</CardDescription>
                </CardHeader>
                <form onSubmit={handleLogin}>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                        {error && <div className="text-sm text-red-500">{error}</div>}
                    </CardContent>
                    <CardFooter className="flex flex-col gap-3">
                        <Button className="w-full" type="submit" disabled={loading}>
                            {loading ? "Accesso in corso..." : "Accedi"}
                        </Button>

                        {/* Google SSO — only shown when google_client_id is configured */}
                        {googleClientId && (
                            <>
                                <div className="relative w-full">
                                    <div className="absolute inset-0 flex items-center">
                                        <span className="w-full border-t" />
                                    </div>
                                    <div className="relative flex justify-center text-xs uppercase">
                                        <span className="bg-card px-2 text-muted-foreground">oppure</span>
                                    </div>
                                </div>
                                <div ref={googleBtnRef} className="w-full flex justify-center" />
                            </>
                        )}
                    </CardFooter>
                </form>
            </Card>
        </div>
    )
}
