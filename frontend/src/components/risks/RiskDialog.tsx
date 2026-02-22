import { useForm } from "react-hook-form"
import { useTranslation } from 'react-i18next'
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Risk, Asset, RiskCategory, RiskOwner, Control } from "@/types"
import { useQuery, useMutation } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { useEffect, useState, useMemo } from "react"
    import { X, Search, Shield, CalendarClock, Wand2, Loader2 } from "lucide-react"

const formSchema = z.object({
    title: z.string().min(2, "Il titolo deve avere almeno 2 caratteri."),
    description: z.string().optional(),
    asset_id: z.coerce.number().min(1, "Seleziona un asset"),
    risk_category_id: z.coerce.number().optional(),

    // Threat & Vulnerability
    threat: z.string().optional(),
    vulnerability: z.string().optional(),

    // Current Risk
    likelihood: z.coerce.number().min(1).max(5),
    impact: z.coerce.number().min(1).max(5),

    // Treatment
    treatment_option: z.enum(['TBD', 'MITIGATE', 'TRANSFER_SHARE', 'ACCEPT', 'AVOID']),
    controls_annex_a: z.array(z.string()).optional(),
    controls_to_implement: z.string().optional(),
    treatment_plan: z.string().optional(),

    // Residual Risk
    residual_likelihood: z.coerce.number().min(1).max(5).optional(),
    residual_impact: z.coerce.number().min(1).max(5).optional(),

    // Ownership & Status
    status: z.enum(['UNPLANNED', 'PLANNED', 'IN_PROGRESS', 'ACCEPTED', 'IMPLEMENTED']),
    risk_owner_id: z.coerce.number().optional(),

    // Review Cycle
    next_review_date: z.string().optional(),
})

interface RiskDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    risk?: Risk
    onSubmit: (values: z.infer<typeof formSchema>) => void
    isLoading?: boolean
}

export function RiskDialog({ open, onOpenChange, risk, onSubmit, isLoading }: RiskDialogProps) {
    const { t } = useTranslation()
    const [controlSearch, setControlSearch] = useState("")
    const [suggestions, setSuggestions] = useState<{
        threats: string[];
        vulnerabilities: string[];
        suggested_controls: string[];
        treatment_tips: string[];
        suggested_treatment_option: string;
        ai_enhanced: boolean;
        ai_available: boolean;
    } | null>(null)

    // AI Risk Suggestions
    const suggestMutation = useMutation({
        mutationFn: async (params: { asset_type?: string; title?: string; description?: string }) => {
            const res = await api.post("/ai/risk-suggestions", params)
            return res.data
        },
        onSuccess: (data) => {
            setSuggestions(data)
        },
    })

    const handleSuggest = () => {
        const assetId = form.getValues("asset_id")
        const selectedAsset = assets?.find(a => a.id === assetId)
        suggestMutation.mutate({
            asset_type: selectedAsset?.type || undefined,
            title: form.getValues("title") || undefined,
            description: form.getValues("description") || undefined,
        })
    }

    // Fetch Assets
    const { data: assets } = useQuery({
        queryKey: ["assets"],
        queryFn: async () => {
            const res = await api.get<Asset[]>("/assets/")
            return res.data
        },
        enabled: open
    })

    // Fetch Categories
    const { data: categories } = useQuery({
        queryKey: ["risk-categories"],
        queryFn: async () => {
            const res = await api.get<RiskCategory[]>("/risk-categories/")
            return res.data
        },
        enabled: open
    })

    // Fetch Owners
    const { data: owners } = useQuery({
        queryKey: ["risk-owners"],
        queryFn: async () => {
            const res = await api.get<RiskOwner[]>("/risk-owners/")
            return res.data
        },
        enabled: open
    })

    // Fetch Controls for Annex A multi-select
    const { data: controls } = useQuery({
        queryKey: ["controls"],
        queryFn: async () => {
            const res = await api.get<Control[]>("/controls")
            return res.data
        },
        enabled: open
    })

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: "",
            description: "",
            asset_id: undefined as unknown as number,
            likelihood: 3,
            impact: 3,
            status: "UNPLANNED",
            treatment_option: "TBD",
            treatment_plan: "",
            controls_to_implement: "",
            controls_annex_a: [],
            threat: "",
            vulnerability: "",
            next_review_date: "",
        },
    })

    // Reset form when dialog opens or risk changes
    useEffect(() => {
        if (open) {
            form.reset({
                title: risk?.title || "",
                description: risk?.description || "",
                asset_id: risk?.asset_id ?? (undefined as unknown as number),
                risk_category_id: risk?.risk_category_id,
                likelihood: risk?.likelihood || 3,
                impact: risk?.impact || 3,
                status: risk?.status || "UNPLANNED",
                treatment_option: risk?.treatment_option || "TBD",
                treatment_plan: risk?.treatment_plan || "",
                controls_to_implement: risk?.controls_to_implement || "",
                controls_annex_a: risk?.controls_annex_a || [],
                threat: risk?.threat || "",
                vulnerability: risk?.vulnerability || "",
                residual_likelihood: risk?.residual_likelihood,
                residual_impact: risk?.residual_impact,
                risk_owner_id: risk?.risk_owner_id,
                next_review_date: risk?.next_review_date ? risk.next_review_date.slice(0, 10) : "",
            })
            setControlSearch("")
            setSuggestions(null)
        }
    }, [open, risk, form])

    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        onSubmit(values)
    }

    // Calculate current risk score
    const currentLikelihood = form.watch("likelihood");
    const currentImpact = form.watch("impact");
    const currentScore = (currentLikelihood || 0) * (currentImpact || 0);

    // Calculate residual risk score
    const residualLikelihood = form.watch("residual_likelihood");
    const residualImpact = form.watch("residual_impact");
    const residualScore = (residualLikelihood && residualImpact) ? residualLikelihood * residualImpact : null;

    // Watch selected controls for the picker
    const selectedControlIds = form.watch("controls_annex_a") || [];

    const getScoreColor = (score: number) => {
        if (score >= 20) return "text-red-500 font-bold";
        if (score >= 15) return "text-orange-500 font-bold";
        if (score >= 6) return "text-yellow-500 font-bold";
        return "text-green-500 font-bold";
    }

    // Filter controls for the picker based on search
    const filteredControls = useMemo(() => {
        if (!controls) return []
        if (!controlSearch.trim()) return controls
        const q = controlSearch.toLowerCase()
        return controls.filter(c =>
            c.id.toLowerCase().includes(q) ||
            c.title.toLowerCase().includes(q) ||
            c.domain.toLowerCase().includes(q)
        )
    }, [controls, controlSearch])

    const toggleControl = (controlId: string) => {
        const current = form.getValues("controls_annex_a") || []
        if (current.includes(controlId)) {
            form.setValue("controls_annex_a", current.filter(id => id !== controlId), { shouldDirty: true })
        } else {
            form.setValue("controls_annex_a", [...current, controlId], { shouldDirty: true })
        }
    }

    const removeControl = (controlId: string) => {
        const current = form.getValues("controls_annex_a") || []
        form.setValue("controls_annex_a", current.filter(id => id !== controlId), { shouldDirty: true })
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{risk ? t('riskDialog.editTitle', { id: risk.risk_id || '' }) : t('riskDialog.addTitle')}</DialogTitle>
                    <DialogDescription>
                        {risk ? t('riskDialog.editDescription') : t('riskDialog.addDescription')}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <Tabs defaultValue="identification" className="w-full">
                            <TabsList className="grid w-full grid-cols-4">
                                <TabsTrigger value="identification">{t('riskDialog.tabs.identification')}</TabsTrigger>
                                <TabsTrigger value="assessment">{t('riskDialog.tabs.assessment')}</TabsTrigger>
                                <TabsTrigger value="treatment">{t('riskDialog.tabs.treatment')}</TabsTrigger>
                                <TabsTrigger value="ownership">{t('riskDialog.tabs.ownership')}</TabsTrigger>
                            </TabsList>

                            {/* TAB 1: IDENTIFICATION */}
                            <TabsContent value="identification" className="space-y-4 pt-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="title"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.riskTitle')}</FormLabel>
                                                <FormControl>
                                                    <Input placeholder={t('riskDialog.placeholders.riskTitle')} {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="risk_category_id"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.category')}</FormLabel>
                                                <Select
                                                    onValueChange={(value) => field.onChange(parseInt(value))}
                                                    value={field.value ? String(field.value) : undefined}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                             <SelectValue placeholder={t('riskDialog.placeholders.category')} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {categories?.map((cat) => (
                                                            <SelectItem key={cat.id} value={String(cat.id)}>{cat.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    control={form.control}
                                    name="asset_id"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('riskDialog.labels.relatedAsset')}</FormLabel>
                                            <Select
                                                onValueChange={(value) => field.onChange(parseInt(value))}
                                                value={field.value ? String(field.value) : undefined}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                         <SelectValue placeholder={t('riskDialog.placeholders.asset')} />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {assets?.map((asset) => (
                                                        <SelectItem key={asset.id} value={String(asset.id)}>
                                                            {asset.name} ({asset.type})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                             <FormLabel>{t('riskDialog.labels.description')}</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder={t('riskDialog.placeholders.description')} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="threat"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.threat')}</FormLabel>
                                                <FormControl>
                                                    <Input placeholder={t('riskDialog.placeholders.threat')} {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="vulnerability"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.vulnerability')}</FormLabel>
                                                <FormControl>
                                                    <Input placeholder={t('riskDialog.placeholders.vulnerability')} {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                {/* AI Suggestion Button & Panel */}
                                <div className="border rounded-lg p-3 bg-muted/30">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleSuggest}
                                        disabled={suggestMutation.isPending}
                                        className="gap-2"
                                    >
                                        {suggestMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                                        {t('riskDialog.ai.suggestThreats')}
                                    </Button>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {t('riskDialog.ai.suggestionsBasedOn')}{suggestions?.ai_enhanced ? " e AI" : ""}.
                                        {form.getValues("asset_id") ? "" : ` ${t('riskDialog.ai.selectAssetFirst')}`}
                                    </p>

                                    {suggestions && (
                                        <div className="mt-3 grid grid-cols-2 gap-3">
                                            <div>
                                                <p className="text-xs font-semibold mb-1.5">{t('riskDialog.ai.suggestedThreats')} <span className="text-muted-foreground font-normal">{t('riskDialog.ai.clickToApply')}</span></p>
                                                <div className="space-y-1">
                                                    {suggestions.threats.map((threat, i) => (
                                                        <button
                                                            key={i}
                                                            type="button"
                                                            className="block w-full text-left text-xs px-2 py-1.5 rounded border bg-background hover:bg-primary/10 hover:border-primary/30 transition-colors"
                                                            onClick={() => {
                                                                const current = form.getValues("threat") || ""
                                                                form.setValue("threat", current ? `${current}; ${threat}` : threat, { shouldDirty: true })
                                                            }}
                                                        >
                                                            {threat}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold mb-1.5">{t('riskDialog.ai.suggestedVulnerabilities')} <span className="text-muted-foreground font-normal">{t('riskDialog.ai.clickToApply')}</span></p>
                                                <div className="space-y-1">
                                                    {suggestions.vulnerabilities.map((v, i) => (
                                                        <button
                                                            key={i}
                                                            type="button"
                                                            className="block w-full text-left text-xs px-2 py-1.5 rounded border bg-background hover:bg-primary/10 hover:border-primary/30 transition-colors"
                                                            onClick={() => {
                                                                const current = form.getValues("vulnerability") || ""
                                                                form.setValue("vulnerability", current ? `${current}; ${v}` : v, { shouldDirty: true })
                                                            }}
                                                        >
                                                            {v}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </TabsContent>

                            {/* TAB 2: ASSESSMENT */}
                            <TabsContent value="assessment" className="space-y-4 pt-4">
                                <div className="p-4 bg-muted rounded-lg mb-4">
                                    <h4 className="font-semibold mb-2">{t('riskDialog.currentRiskScore')} <span className={getScoreColor(currentScore)}>{currentScore}</span></h4>
                                    <p className="text-sm text-muted-foreground">{t('riskDialog.currentRiskScoreDesc')}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-8">
                                    <FormField
                                        control={form.control}
                                        name="likelihood"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.likelihood')}</FormLabel>
                                                <Select onValueChange={field.onChange} value={String(field.value)}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={t('riskDialog.placeholders.select')} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {[1, 2, 3, 4, 5].map((val) => (
                                                            <SelectItem key={val} value={String(val)}>{val}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormDescription>{t('riskDialog.likelihoodDesc')}</FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="impact"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.impact')}</FormLabel>
                                                <Select onValueChange={field.onChange} value={String(field.value)}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={t('riskDialog.placeholders.select')} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {[1, 2, 3, 4, 5].map((val) => (
                                                            <SelectItem key={val} value={String(val)}>{val}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormDescription>{t('riskDialog.impactDesc')}</FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="border-t pt-4 mt-4">
                                    <h4 className="font-semibold mb-4">{t('riskDialog.residualRisk')}</h4>
                                    <div className="grid grid-cols-2 gap-8">
                                        <FormField
                                            control={form.control}
                                            name="residual_likelihood"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t('riskDialog.labels.targetLikelihood')}</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value ? String(field.value) : undefined}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder={t('riskDialog.placeholders.select')} />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {[1, 2, 3, 4, 5].map((val) => (
                                                                <SelectItem key={val} value={String(val)}>{val}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="residual_impact"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t('riskDialog.labels.targetImpact')}</FormLabel>
                                                    <Select onValueChange={field.onChange} value={field.value ? String(field.value) : undefined}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder={t('riskDialog.placeholders.select')} />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {[1, 2, 3, 4, 5].map((val) => (
                                                                <SelectItem key={val} value={String(val)}>{val}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    {residualScore !== null && (
                                        <div className="mt-2 text-sm font-medium">
                                            {t('riskDialog.residualScore')} <span className={getScoreColor(residualScore)}>{residualScore}</span>
                                        </div>
                                    )}
                                </div>
                            </TabsContent>

                            {/* TAB 3: TREATMENT */}
                            <TabsContent value="treatment" className="space-y-4 pt-4">
                                <FormField
                                    control={form.control}
                                    name="treatment_option"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('riskDialog.labels.treatmentStrategy')}</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={t('riskDialog.placeholders.strategy')} />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="TBD">{t('riskDialog.treatmentOptions.tbd')}</SelectItem>
                                                    <SelectItem value="MITIGATE">{t('riskDialog.treatmentOptions.mitigate')}</SelectItem>
                                                    <SelectItem value="TRANSFER_SHARE">{t('riskDialog.treatmentOptions.transfer')}</SelectItem>
                                                    <SelectItem value="ACCEPT">{t('riskDialog.treatmentOptions.accept')}</SelectItem>
                                                    <SelectItem value="AVOID">{t('riskDialog.treatmentOptions.avoid')}</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                {/* AI Treatment Suggestions */}
                                {suggestions && (
                                    <div className="border rounded-lg p-3 bg-muted/30 space-y-3">
                                        <p className="text-xs font-semibold flex items-center gap-1.5">
                                            <Wand2 className="h-3.5 w-3.5" />
                                            {t('riskDialog.ai.treatmentSuggestions')}
                                            {suggestions.ai_enhanced && <span className="text-primary">(AI)</span>}
                                        </p>

                                        {suggestions.suggested_treatment_option !== form.getValues("treatment_option") && (
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-muted-foreground">{t('riskDialog.ai.suggestedStrategy')}</span>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-6 text-xs"
                                                    onClick={() => form.setValue("treatment_option", suggestions.suggested_treatment_option as "TBD" | "MITIGATE" | "TRANSFER_SHARE" | "ACCEPT" | "AVOID", { shouldDirty: true })}
                                                >
                                                    {suggestions.suggested_treatment_option}
                                                </Button>
                                            </div>
                                        )}

                                        {suggestions.treatment_tips.length > 0 && (
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-1">{t('riskDialog.ai.treatmentTips')} <span className="font-normal">{t('riskDialog.ai.clickToAdd')}</span>:</p>
                                                <div className="space-y-1">
                                                    {suggestions.treatment_tips.map((tip, i) => (
                                                        <button
                                                            key={i}
                                                            type="button"
                                                            className="block w-full text-left text-xs px-2 py-1.5 rounded border bg-background hover:bg-primary/10 hover:border-primary/30 transition-colors"
                                                            onClick={() => {
                                                                const current = form.getValues("treatment_plan") || ""
                                                                const bullet = `- ${tip}`
                                                                form.setValue("treatment_plan", current ? `${current}\n${bullet}` : bullet, { shouldDirty: true })
                                                            }}
                                                        >
                                                            {tip}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {suggestions.suggested_controls.length > 0 && (
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-1">{t('riskDialog.ai.suggestedControls')} <span className="font-normal">{t('riskDialog.ai.clickToLink')}</span>:</p>
                                                <div className="flex flex-wrap gap-1">
                                                    {suggestions.suggested_controls.map(cid => {
                                                        const isLinked = selectedControlIds.includes(cid)
                                                        return (
                                                            <Badge
                                                                key={cid}
                                                                variant={isLinked ? "default" : "outline"}
                                                                className={`text-xs cursor-pointer ${isLinked ? "" : "hover:bg-primary/10"}`}
                                                                onClick={() => { if (!isLinked) toggleControl(cid) }}
                                                            >
                                                                {cid} {isLinked ? "✓" : "+"}
                                                            </Badge>
                                                        )
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {!suggestions && (
                                    <div className="border rounded-lg p-3 bg-muted/30">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={handleSuggest}
                                            disabled={suggestMutation.isPending}
                                            className="gap-2"
                                        >
                                            {suggestMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                                            {t('riskDialog.ai.suggestTreatment')}
                                        </Button>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {t('riskDialog.ai.suggestTreatmentDesc')}
                                        </p>
                                    </div>
                                )}

                                {/* Annex A Controls Multi-Select */}
                                <div className="space-y-2">
                                    <FormLabel className="flex items-center gap-2">
                                        <Shield className="h-4 w-4" />
                                        {t('riskDialog.labels.annexAControls')}
                                    </FormLabel>
                                    <FormDescription>
                                        {t('riskDialog.annexADescription')}
                                    </FormDescription>

                                    {/* Selected controls as badges */}
                                    {selectedControlIds.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5 p-2 bg-muted/50 rounded-md">
                                            {selectedControlIds.map(cid => {
                                                const ctrl = controls?.find(c => c.id === cid)
                                                return (
                                                    <Badge
                                                        key={cid}
                                                        variant="secondary"
                                                        className="text-xs gap-1 pr-1 cursor-pointer hover:bg-destructive/20"
                                                        onClick={() => removeControl(cid)}
                                                    >
                                                        {cid}
                                                        {ctrl && <span className="text-muted-foreground max-w-[120px] truncate">- {ctrl.title}</span>}
                                                        <X className="h-3 w-3 ml-0.5" />
                                                    </Badge>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {/* Search input */}
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder={t('riskDialog.placeholders.searchControls')}
                                            className="pl-9"
                                            value={controlSearch}
                                            onChange={(e) => setControlSearch(e.target.value)}
                                        />
                                    </div>

                                    {/* Scrollable control list */}
                                    <div className="border rounded-md max-h-[180px] overflow-y-auto">
                                        {filteredControls.length === 0 ? (
                                            <div className="p-3 text-sm text-muted-foreground text-center">
                                                {controls ? t('riskDialog.noControlsFound') : t('riskDialog.loadingControls')}
                                            </div>
                                        ) : (
                                            filteredControls.map(ctrl => {
                                                const isSelected = selectedControlIds.includes(ctrl.id)
                                                return (
                                                    <div
                                                        key={ctrl.id}
                                                        className={`flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer hover:bg-muted/50 border-b last:border-b-0 transition-colors ${isSelected ? 'bg-primary/10' : ''}`}
                                                        onClick={() => toggleControl(ctrl.id)}
                                                    >
                                                        <div className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center ${isSelected ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/30'}`}>
                                                            {isSelected && <span className="text-[10px] font-bold">✓</span>}
                                                        </div>
                                                        <span className="font-mono text-xs font-bold flex-shrink-0 w-12">{ctrl.id}</span>
                                                        <span className="truncate">{ctrl.title}</span>
                                                        <Badge variant="outline" className="text-[9px] ml-auto flex-shrink-0">{ctrl.domain}</Badge>
                                                    </div>
                                                )
                                            })
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {t('riskDialog.linkedControlsCount', { count: selectedControlIds.length })}
                                    </p>
                                </div>

                                <FormField
                                    control={form.control}
                                    name="controls_to_implement"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('riskDialog.labels.additionalControls')}</FormLabel>
                                            <FormControl>
                                                <Input placeholder={t('riskDialog.placeholders.additionalControls')} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="treatment_plan"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('riskDialog.labels.treatmentPlan')}</FormLabel>
                                            <FormControl>
                                                <Textarea className="h-32" placeholder={t('riskDialog.placeholders.treatmentPlan')} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </TabsContent>

                            {/* TAB 4: OWNERSHIP */}
                            <TabsContent value="ownership" className="space-y-4 pt-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="status"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.riskStatus')}</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={t('riskDialog.placeholders.status')} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="UNPLANNED">{t('riskDialog.statusOptions.unplanned')}</SelectItem>
                                                        <SelectItem value="PLANNED">{t('riskDialog.statusOptions.planned')}</SelectItem>
                                                        <SelectItem value="IN_PROGRESS">{t('riskDialog.statusOptions.inProgress')}</SelectItem>
                                                        <SelectItem value="ACCEPTED">{t('riskDialog.statusOptions.accepted')}</SelectItem>
                                                        <SelectItem value="IMPLEMENTED">{t('riskDialog.statusOptions.implemented')}</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="risk_owner_id"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.riskOwner')}</FormLabel>
                                                <Select
                                                    onValueChange={(value) => field.onChange(parseInt(value))}
                                                    value={field.value ? String(field.value) : undefined}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                             <SelectValue placeholder={t('riskDialog.placeholders.owner')} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {owners?.map((owner) => (
                                                            <SelectItem key={owner.id} value={String(owner.id)}>{owner.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                
                                {/* Review Cycle */}
                                <div className="border-t pt-4 mt-4">
                                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                                        <CalendarClock className="h-4 w-4" />
                                        {t('riskDialog.reviewCycle')}
                                    </h4>
                                    <FormField
                                        control={form.control}
                                        name="next_review_date"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('riskDialog.labels.nextReviewDate')}</FormLabel>
                                                <FormControl>
                                                    <Input type="date" {...field} />
                                                </FormControl>
                                                <FormDescription>
                                                    {t('riskDialog.reviewCycleDesc')}
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    {risk?.last_reviewed_at && (
                                        <div className="mt-3 p-3 bg-muted rounded-lg text-sm">
                                            <p className="font-medium">{t('riskDialog.lastReview')}</p>
                                            <p className="text-muted-foreground">
                                                {t('riskDialog.lastReviewInfo', { date: new Date(risk.last_reviewed_at).toLocaleDateString("it-IT"), reviewer: risk.last_reviewed_by || t('riskDialog.unknown') })}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </TabsContent>
                        </Tabs>

                        <DialogFooter className="mt-6">
                            <Button type="submit" disabled={isLoading}>{isLoading ? t('riskDialog.saving') : t('riskDialog.saveRisk')}</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
