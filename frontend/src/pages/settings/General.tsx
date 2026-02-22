import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Loader2, Save, Globe } from "lucide-react"
import type { GeneralSettings } from "@/types"
import { useEffect } from "react"
import i18n from "@/i18n"

const generalSchema = z.object({
    org_name: z.string().optional(),
    industry: z.string().optional(),
    scope_description: z.string().optional(),
    employee_count: z.string().optional(),
    certification_target_date: z.string().optional(),
})

type GeneralFormValues = z.infer<typeof generalSchema>

export default function GeneralSettingsPage() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    const form = useForm<GeneralFormValues>({
        resolver: zodResolver(generalSchema),
        defaultValues: {
            org_name: "",
            industry: "",
            scope_description: "",
            employee_count: "",
            certification_target_date: "",
        },
    })

    const { data, isLoading } = useQuery({
        queryKey: ["settings-general"],
        queryFn: async () => {
            const res = await api.get<GeneralSettings>("/settings/general")
            return res.data
        },
    })

    useEffect(() => {
        if (data) {
            form.reset({
                org_name: data.org_name || "",
                industry: data.industry || "",
                scope_description: data.scope_description || "",
                employee_count: data.employee_count || "",
                certification_target_date: data.certification_target_date || "",
            })
        }
    }, [data, form])

    const updateMutation = useMutation({
        mutationFn: async (values: GeneralFormValues) => {
            const res = await api.put<GeneralSettings>("/settings/general", values)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["settings-general"] })
            toast.success(t("settingsGeneral.saveSuccess"))
        },
        onError: () => {
            toast.error(t("settingsGeneral.saveError"))
        },
    })

    const onSubmit = (values: GeneralFormValues) => {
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
                <h2 className="text-3xl font-bold tracking-tight">{t("settingsGeneral.title")}</h2>
                <p className="text-muted-foreground mt-1">
                    {t("settingsGeneral.subtitle")}
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t("settingsGeneral.cardTitle")}</CardTitle>
                    <CardDescription>
                        {t("settingsGeneral.cardDescription")}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="org_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("settingsGeneral.orgNameLabel")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("settingsGeneral.orgNamePlaceholder")} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="industry"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("settingsGeneral.industryLabel")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("settingsGeneral.industryPlaceholder")} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="scope_description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("settingsGeneral.scopeLabel")}</FormLabel>
                                        <FormControl>
                                            <Textarea
                                                placeholder={t("settingsGeneral.scopePlaceholder")}
                                                rows={3}
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="employee_count"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("settingsGeneral.employeeCountLabel")}</FormLabel>
                                            <FormControl>
                                                <Input placeholder={t("settingsGeneral.employeeCountPlaceholder")} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="certification_target_date"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("settingsGeneral.certDateLabel")}</FormLabel>
                                            <FormControl>
                                                <Input type="date" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <div className="flex justify-end pt-2">
                                <Button type="submit" disabled={updateMutation.isPending}>
                                    {updateMutation.isPending ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <Save className="mr-2 h-4 w-4" />
                                    )}
                                    {t("settingsGeneral.saveButton")}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            {/* Language Switcher */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Globe className="h-5 w-5" />
                        {t("settingsGeneral.languageCardTitle")}
                    </CardTitle>
                    <CardDescription>
                        {t("settingsGeneral.languageCardDescription")}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="max-w-xs space-y-2">
                        <label className="text-sm font-medium">{t("settingsGeneral.languageLabel")}</label>
                        <Select
                            value={i18n.language?.startsWith("en") ? "en" : "it"}
                            onValueChange={(value) => {
                                i18n.changeLanguage(value)
                                toast.success(t("settingsGeneral.languageChanged"))
                            }}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="it">🇮🇹 {t("settingsGeneral.languageIT")}</SelectItem>
                                <SelectItem value="en">🇬🇧 {t("settingsGeneral.languageEN")}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
