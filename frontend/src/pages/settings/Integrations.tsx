import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { toast } from "sonner"
import { Loader2, Save, Eye, EyeOff, CheckCircle2, XCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { IntegrationSettings } from "@/types"
import { useEffect, useState } from "react"

const integrationsSchema = z.object({
    google_client_id: z.string().optional(),
    openai_api_key: z.string().optional(),
    openai_model: z.string().optional(),
})

type IntegrationsFormValues = z.infer<typeof integrationsSchema>

export default function IntegrationSettingsPage() {
    const queryClient = useQueryClient()
    const [showApiKey, setShowApiKey] = useState(false)

    const form = useForm<IntegrationsFormValues>({
        resolver: zodResolver(integrationsSchema),
        defaultValues: {
            google_client_id: "",
            openai_api_key: "",
            openai_model: "",
        },
    })

    const { data, isLoading } = useQuery({
        queryKey: ["settings-integrations"],
        queryFn: async () => {
            const res = await api.get<IntegrationSettings>("/settings/integrations")
            return res.data
        },
    })

    useEffect(() => {
        if (data) {
            form.reset({
                google_client_id: data.google_client_id || "",
                openai_api_key: "",  // Never pre-fill the actual key
                openai_model: data.openai_model || "gpt-4o-mini",
            })
        }
    }, [data, form])

    const updateMutation = useMutation({
        mutationFn: async (values: IntegrationsFormValues) => {
            // Only send fields that were actually changed
            const payload: Record<string, string | undefined> = {}
            if (values.google_client_id !== (data?.google_client_id || "")) {
                payload.google_client_id = values.google_client_id || ""
            }
            if (values.openai_api_key) {
                payload.openai_api_key = values.openai_api_key
            }
            if (values.openai_model !== (data?.openai_model || "gpt-4o-mini")) {
                payload.openai_model = values.openai_model
            }
            // If nothing changed, still send the request (backend handles it gracefully)
            if (Object.keys(payload).length === 0) {
                return data
            }
            const res = await api.put<IntegrationSettings>("/settings/integrations", payload)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["settings-integrations"] })
            form.setValue("openai_api_key", "")
            setShowApiKey(false)
            toast.success("Integration settings saved")
        },
        onError: () => {
            toast.error("Failed to save integration settings")
        },
    })

    const clearApiKey = useMutation({
        mutationFn: async () => {
            const res = await api.put<IntegrationSettings>("/settings/integrations", {
                openai_api_key: "",
            })
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["settings-integrations"] })
            form.setValue("openai_api_key", "")
            toast.success("OpenAI API key cleared")
        },
        onError: () => {
            toast.error("Failed to clear API key")
        },
    })

    const onSubmit = (values: IntegrationsFormValues) => {
        updateMutation.mutate(values)
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">Integrations</h2>
                <p className="text-muted-foreground mt-1">
                    Configure external service connections for Google SSO and AI features.
                </p>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Google OAuth */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Google OAuth (SSO)</CardTitle>
                            <CardDescription>
                                Enable "Sign in with Google" on the login page. Get a Client ID
                                from the Google Cloud Console (APIs & Services &gt; Credentials).
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <FormField
                                control={form.control}
                                name="google_client_id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Google Client ID</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="123456789.apps.googleusercontent.com"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    {/* OpenAI */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle>OpenAI API</CardTitle>
                                    <CardDescription className="mt-1.5">
                                        Powers AI-assisted risk suggestions, gap insights, and policy drafting.
                                        Without an API key, the app falls back to smart templates.
                                    </CardDescription>
                                </div>
                                {data?.openai_api_key_configured ? (
                                    <Badge variant="default" className="flex items-center gap-1">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Configured {data.openai_api_key_hint}
                                    </Badge>
                                ) : (
                                    <Badge variant="secondary" className="flex items-center gap-1">
                                        <XCircle className="h-3 w-3" />
                                        Not configured
                                    </Badge>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="openai_api_key"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>API Key</FormLabel>
                                        <div className="flex gap-2">
                                            <FormControl>
                                                <div className="relative flex-1">
                                                    <Input
                                                        type={showApiKey ? "text" : "password"}
                                                        placeholder={data?.openai_api_key_configured
                                                            ? "Enter new key to replace existing one"
                                                            : "sk-..."}
                                                        {...field}
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="absolute right-0 top-0 h-full px-3"
                                                        onClick={() => setShowApiKey(!showApiKey)}
                                                    >
                                                        {showApiKey ? (
                                                            <EyeOff className="h-4 w-4" />
                                                        ) : (
                                                            <Eye className="h-4 w-4" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </FormControl>
                                            {data?.openai_api_key_configured && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => clearApiKey.mutate()}
                                                    disabled={clearApiKey.isPending}
                                                >
                                                    Clear Key
                                                </Button>
                                            )}
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="openai_model"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Model</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="gpt-4o-mini"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={updateMutation.isPending}>
                            {updateMutation.isPending ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Save className="mr-2 h-4 w-4" />
                            )}
                            Save Changes
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    )
}
