import { useEffect, useState, useMemo } from "react"
import { useForm } from "react-hook-form"
import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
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
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Document, Control, DocumentStatus } from "@/types"
import { api } from "@/lib/api"
import { X, Search, FileText, CheckCircle2, Send, RotateCcw } from "lucide-react"

const formSchema = z.object({
    code: z.string().min(1, "Il codice e' obbligatorio."),
    title: z.string().min(2, "Il titolo deve avere almeno 2 caratteri."),
    type: z.string().min(1, "Il tipo e' obbligatorio."),
    status: z.enum(["DRAFT", "REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"]),
    version: z.string().min(1, "La versione e' obbligatoria."),
    google_drive_url: z.string().url("URL non valido.").optional().or(z.literal("")),
    reviewer_email: z.string().email("Email non valida.").optional().or(z.literal("")),
    next_review_date: z.string().optional(),
    description: z.string().optional(),
    control_ids: z.array(z.string()).optional(),
})

interface DocumentDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    document?: Document
    onSubmit: (values: z.infer<typeof formSchema>) => void
    isLoading?: boolean
}

/** Status transitions the user can trigger via workflow buttons (not the dropdown). */
const WORKFLOW_ACTIONS: Record<DocumentStatus, { label: string; target: DocumentStatus; icon: typeof Send; variant?: "default" | "outline" | "destructive" }[]> = {
    DRAFT: [
        { label: "documentDialog.workflow.sendForReview", target: "REVIEW", icon: Send },
    ],
    REVIEW: [
        { label: "documentDialog.workflow.approve", target: "APPROVED", icon: CheckCircle2 },
        { label: "documentDialog.workflow.backToDraft", target: "DRAFT", icon: RotateCcw, variant: "outline" },
    ],
    APPROVED: [
        { label: "documentDialog.workflow.publish", target: "PUBLISHED", icon: Send },
    ],
    PUBLISHED: [],
    ARCHIVED: [
        { label: "documentDialog.workflow.reactivate", target: "DRAFT", icon: RotateCcw, variant: "outline" },
    ],
}

export function DocumentDialog({ open, onOpenChange, document, onSubmit, isLoading }: DocumentDialogProps) {
    const { t } = useTranslation()
    const [controlSearch, setControlSearch] = useState("")

    const toDateInput = (v?: string) => {
        if (!v) return ""
        return v.slice(0, 10)
    }

    // Fetch Controls for multi-select
    const { data: controls } = useQuery({
        queryKey: ["controls"],
        queryFn: async () => {
            const res = await api.get<Control[]>("/controls/")
            return res.data
        },
        enabled: open
    })

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            code: document?.code || "",
            title: document?.title || "",
            type: document?.type || "Policy",
            status: document?.status || "DRAFT",
            version: document?.version || "1.0",
            google_drive_url: document?.google_drive_url || "",
            reviewer_email: document?.reviewer_email || "",
            next_review_date: toDateInput(document?.next_review_date),
            description: document?.description || "",
            control_ids: document?.control_ids || [],
        },
    })

    useEffect(() => {
        if (open) {
            form.reset({
                code: document?.code || "",
                title: document?.title || "",
                type: document?.type || "Policy",
                status: document?.status || "DRAFT",
                version: document?.version || "1.0",
                google_drive_url: document?.google_drive_url || "",
                reviewer_email: document?.reviewer_email || "",
                next_review_date: toDateInput(document?.next_review_date),
                description: document?.description || "",
                control_ids: document?.control_ids || [],
            })
            setControlSearch("")
        }
    }, [open, document, form])

    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        const cleaned = {
            ...values,
            google_drive_url: values.google_drive_url || undefined,
            reviewer_email: values.reviewer_email || undefined,
            next_review_date: values.next_review_date || undefined,
            description: values.description || undefined,
            control_ids: values.control_ids && values.control_ids.length > 0 ? values.control_ids : undefined,
        }
        onSubmit(cleaned)
    }

    /** Handle workflow action — set the target status and submit immediately. */
    const handleWorkflowAction = (targetStatus: DocumentStatus) => {
        form.setValue("status", targetStatus)
        // Trigger submit with the new status
        form.handleSubmit((values) => {
            const cleaned = {
                ...values,
                status: targetStatus,
                google_drive_url: values.google_drive_url || undefined,
                reviewer_email: values.reviewer_email || undefined,
                next_review_date: values.next_review_date || undefined,
                description: values.description || undefined,
                control_ids: values.control_ids && values.control_ids.length > 0 ? values.control_ids : undefined,
            }
            onSubmit(cleaned)
        })()
    }

    // Watch selected controls
    const selectedControlIds = form.watch("control_ids") || []
    const currentStatus = form.watch("status") || "DRAFT"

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
        const current = form.getValues("control_ids") || []
        if (current.includes(controlId)) {
            form.setValue("control_ids", current.filter(id => id !== controlId), { shouldDirty: true })
        } else {
            form.setValue("control_ids", [...current, controlId], { shouldDirty: true })
        }
    }

    const removeControl = (controlId: string) => {
        const current = form.getValues("control_ids") || []
        form.setValue("control_ids", current.filter(id => id !== controlId), { shouldDirty: true })
    }

    const workflowActions = document ? WORKFLOW_ACTIONS[currentStatus] || [] : []

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{document ? t('documentDialog.editTitle') : t('documentDialog.addTitle')}</DialogTitle>
                    <DialogDescription>
                        {document ? t('documentDialog.editDescription') : t('documentDialog.addDescription')}
                    </DialogDescription>
                </DialogHeader>

                {/* Review workflow info banner (editing only) */}
                {document && (
                    <div className="space-y-2">
                        {document.reviewed_by && (
                            <div className="text-xs bg-green-500/10 border border-green-500/20 rounded-md px-3 py-2 flex items-center gap-2">
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                                <span>
                                    {t('documentDialog.approvedBy')} <strong>{document.reviewed_by}</strong>
                                    {document.reviewed_at && (
                                        <> {t('documentDialog.approvedOn')} {new Date(document.reviewed_at).toLocaleDateString("it-IT")}</>
                                    )}
                                </span>
                            </div>
                        )}
                        {workflowActions.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {workflowActions.map((action) => (
                                    <Button
                                        key={action.target}
                                        type="button"
                                        variant={action.variant || "default"}
                                        size="sm"
                                        disabled={isLoading}
                                        onClick={() => handleWorkflowAction(action.target)}
                                    >
                                        <action.icon className="mr-1.5 h-3.5 w-3.5" />
                                        {t(action.label)}
                                    </Button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <div className="grid grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="code"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('documentDialog.labels.code')}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t('documentDialog.placeholders.code')} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="col-span-2">
                                <FormField
                                    control={form.control}
                                    name="title"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>{t('documentDialog.labels.title')}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t('documentDialog.placeholders.title')} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('documentDialog.labels.type')}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('documentDialog.placeholders.type')} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="Policy">{t('documentDialog.types.policy')}</SelectItem>
                                                <SelectItem value="Procedure">{t('documentDialog.types.procedure')}</SelectItem>
                                                <SelectItem value="Standard">{t('documentDialog.types.standard')}</SelectItem>
                                                <SelectItem value="Guideline">{t('documentDialog.types.guideline')}</SelectItem>
                                                <SelectItem value="Template">{t('documentDialog.types.template')}</SelectItem>
                                                <SelectItem value="Record">{t('documentDialog.types.record')}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('documentDialog.labels.status')}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('documentDialog.placeholders.status')} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="DRAFT">{t('documentDialog.statuses.draft')}</SelectItem>
                                                <SelectItem value="REVIEW">{t('documentDialog.statuses.review')}</SelectItem>
                                                <SelectItem value="APPROVED">{t('documentDialog.statuses.approved')}</SelectItem>
                                                <SelectItem value="PUBLISHED">{t('documentDialog.statuses.published')}</SelectItem>
                                                <SelectItem value="ARCHIVED">{t('documentDialog.statuses.archived')}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="version"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('documentDialog.labels.version')}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t('documentDialog.placeholders.version')} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="reviewer_email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('documentDialog.labels.reviewerEmail')}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t('documentDialog.placeholders.reviewerEmail')} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="next_review_date"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('documentDialog.labels.nextReviewDate')}</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="google_drive_url"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('documentDialog.labels.googleDriveUrl')}</FormLabel>
                                    <FormControl>
                                        <Input placeholder="https://drive.google.com/..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('documentDialog.labels.description')}</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder={t('documentDialog.placeholders.description')} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Linked Annex A Controls Multi-Select */}
                        <div className="space-y-2">
                            <FormLabel className="flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                {t('documentDialog.labels.linkedControls')}
                            </FormLabel>
                            <p className="text-xs text-muted-foreground">
                                {t('documentDialog.controlsDescription')}
                            </p>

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
                                    placeholder={t('documentDialog.placeholders.controlSearch')}
                                    className="pl-9"
                                    value={controlSearch}
                                    onChange={(e) => setControlSearch(e.target.value)}
                                />
                            </div>

                            {/* Scrollable control list */}
                            <div className="border rounded-md max-h-[160px] overflow-y-auto">
                                {filteredControls.length === 0 ? (
                                    <div className="p-3 text-sm text-muted-foreground text-center">
                                        {controls ? t('documentDialog.noControlsFound') : t('documentDialog.loadingControls')}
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
                                                    {isSelected && <span className="text-[10px] font-bold">&#10003;</span>}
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
                                {t('documentDialog.linkedControlsCount', { count: selectedControlIds.length })}
                            </p>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                {t('common.actions.cancel')}
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? t('common.states.saving') : t('documentDialog.saveDocument')}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
