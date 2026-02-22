import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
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
import { Loader2, Save, Plus, X, AlertTriangle } from "lucide-react"
import type { SecuritySettings } from "@/types"
import { useEffect, useState } from "react"

const securitySchema = z.object({
    access_token_expire_minutes: z.coerce
        .number()
        .min(5, "Minimum 5 minutes")
        .max(1440, "Maximum 1440 minutes (24 hours)"),
})

type SecurityFormValues = z.infer<typeof securitySchema>

export default function SecuritySettingsPage() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [corsOrigins, setCorsOrigins] = useState<string[]>([])
    const [newOrigin, setNewOrigin] = useState("")
    const [originError, setOriginError] = useState("")

    const form = useForm<SecurityFormValues>({
        resolver: zodResolver(securitySchema),
        defaultValues: {
            access_token_expire_minutes: 30,
        },
    })

    const { data, isLoading } = useQuery({
        queryKey: ["settings-security"],
        queryFn: async () => {
            const res = await api.get<SecuritySettings>("/settings/security")
            return res.data
        },
    })

    useEffect(() => {
        if (data) {
            form.reset({
                access_token_expire_minutes: data.access_token_expire_minutes,
            })
            setCorsOrigins(data.cors_origins || [])
        }
    }, [data, form])

    const updateMutation = useMutation({
        mutationFn: async (values: SecurityFormValues) => {
            const payload = {
                access_token_expire_minutes: values.access_token_expire_minutes,
                cors_origins: corsOrigins,
            }
            const res = await api.put<SecuritySettings>("/settings/security", payload)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["settings-security"] })
            toast.success(t("settingsSecurity.saveSuccess"))
        },
        onError: (err: any) => {
            const detail = err.response?.data?.detail
            toast.error(detail || t("settingsSecurity.saveError"))
        },
    })

    const addOrigin = () => {
        const trimmed = newOrigin.trim()
        if (!trimmed) return

        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            setOriginError(t("settingsSecurity.originMustStartWithHttp"))
            return
        }
        if (corsOrigins.includes(trimmed)) {
            setOriginError(t("settingsSecurity.originAlreadyExists"))
            return
        }

        setCorsOrigins([...corsOrigins, trimmed])
        setNewOrigin("")
        setOriginError("")
    }

    const removeOrigin = (index: number) => {
        setCorsOrigins(corsOrigins.filter((_, i) => i !== index))
    }

    const handleOriginKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault()
            addOrigin()
        }
    }

    const onSubmit = (values: SecurityFormValues) => {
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
                <h2 className="text-3xl font-bold tracking-tight">{t("settingsSecurity.title")}</h2>
                <p className="text-muted-foreground mt-1">
                    {t("settingsSecurity.subtitle")}
                </p>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Token Expiry */}
                    <Card>
                        <CardHeader>
                        <CardTitle>{t("settingsSecurity.authentication")}</CardTitle>
                        <CardDescription>
                            {t("settingsSecurity.authenticationDescription")}
                        </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <FormField
                                control={form.control}
                                name="access_token_expire_minutes"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("settingsSecurity.tokenExpiry")}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                min={5}
                                                max={1440}
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                        <p className="text-xs text-muted-foreground">
                                            {t("settingsSecurity.tokenExpiryHelp")}
                                        </p>
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    {/* CORS Origins */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                CORS Origins
                                <Badge />
                            </CardTitle>
                            <CardDescription>
                                {t("settingsSecurity.corsDescription")}
                            </CardDescription>
                            <div className="flex items-start gap-2 rounded-md border border-yellow-200 bg-yellow-50 dark:border-yellow-900 dark:bg-yellow-950 p-3 mt-2">
                                <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-500 mt-0.5 shrink-0" />
                                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                                    {t("settingsSecurity.corsWarning")}
                                </p>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="https://example.com"
                                    value={newOrigin}
                                    onChange={(e) => {
                                        setNewOrigin(e.target.value)
                                        setOriginError("")
                                    }}
                                    onKeyDown={handleOriginKeyDown}
                                />
                                <Button type="button" variant="outline" onClick={addOrigin}>
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                            {originError && (
                                <p className="text-sm text-destructive">{originError}</p>
                            )}

                            {corsOrigins.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-2">
                                    {t("settingsSecurity.noCustomOrigins")}
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {corsOrigins.map((origin, index) => (
                                        <div
                                            key={index}
                                            className="flex items-center justify-between rounded-md border px-3 py-2"
                                        >
                                            <code className="text-sm">{origin}</code>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7"
                                                onClick={() => removeOrigin(index)}
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={updateMutation.isPending}>
                            {updateMutation.isPending ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Save className="mr-2 h-4 w-4" />
                            )}
                            {t("settingsSecurity.saveChanges")}
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    )
}

/* Inline badge — avoids importing from shadcn since we only need a simple label */
function Badge() {
    const { t } = useTranslation()
    return (
        <span className="ml-1 rounded bg-yellow-100 dark:bg-yellow-900 px-1.5 py-0.5 text-xs font-normal text-yellow-700 dark:text-yellow-300">
            {t("settingsSecurity.requiresRestart")}
        </span>
    )
}
