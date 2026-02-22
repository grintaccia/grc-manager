import { useEffect, useState, useMemo } from "react"
import { useForm } from "react-hook-form"
import { useQuery } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslation } from "react-i18next"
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
import { AuditFinding, Control } from "@/types"
import { api } from "@/lib/api"
import { Search, Shield } from "lucide-react"

const formSchema = z.object({
    finding_type: z.enum(["OBSERVATION", "MINOR_NC", "MAJOR_NC", "OPPORTUNITY"]),
    title: z.string().min(2, "Il titolo deve avere almeno 2 caratteri."),
    description: z.string().optional(),
    control_id: z.string().optional(),
    evidence_ref: z.string().optional(),
    status: z.enum(["OPEN", "IN_PROGRESS", "CLOSED"]),
    due_date: z.string().optional(),
})

interface FindingDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    auditId: number
    finding?: AuditFinding
    onSubmit: (values: any) => void
    isLoading?: boolean
}

export function FindingDialog({ open, onOpenChange, auditId, finding, onSubmit, isLoading }: FindingDialogProps) {
    const { t } = useTranslation()
    const [controlSearch, setControlSearch] = useState("")

    const toDateInput = (v?: string) => {
        if (!v) return ""
        return v.slice(0, 10)
    }

    // Fetch controls for selection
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
            finding_type: finding?.finding_type || "OBSERVATION",
            title: finding?.title || "",
            description: finding?.description || "",
            control_id: finding?.control_id || "",
            evidence_ref: finding?.evidence_ref || "",
            status: finding?.status || "OPEN",
            due_date: toDateInput(finding?.due_date),
        },
    })

    useEffect(() => {
        if (open) {
            form.reset({
                finding_type: finding?.finding_type || "OBSERVATION",
                title: finding?.title || "",
                description: finding?.description || "",
                control_id: finding?.control_id || "",
                evidence_ref: finding?.evidence_ref || "",
                status: finding?.status || "OPEN",
                due_date: toDateInput(finding?.due_date),
            })
            setControlSearch("")
        }
    }, [open, finding, form])

    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        const cleaned = {
            ...values,
            audit_id: auditId,
            description: values.description || undefined,
            control_id: values.control_id || undefined,
            evidence_ref: values.evidence_ref || undefined,
            due_date: values.due_date || undefined,
        }
        onSubmit(cleaned)
    }

    // Filter controls for display
    const filteredControls = useMemo(() => {
        if (!controls) return []
        if (!controlSearch.trim()) return controls.slice(0, 20) // Show first 20 by default
        const q = controlSearch.toLowerCase()
        return controls.filter(c =>
            c.id.toLowerCase().includes(q) ||
            c.title.toLowerCase().includes(q) ||
            c.domain.toLowerCase().includes(q)
        )
    }, [controls, controlSearch])

    const selectedControl = controls?.find(c => c.id === form.watch("control_id"))

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{finding ? t("findingDialog.editTitle") : t("findingDialog.addTitle")}</DialogTitle>
                    <DialogDescription>
                        {finding ? t("findingDialog.editDescription") : t("findingDialog.addDescription")}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("findingDialog.labels.title")}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t("findingDialog.placeholders.title")} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="finding_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("findingDialog.labels.type")}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t("findingDialog.placeholders.type")} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="OBSERVATION">{t("findingDialog.types.observation")}</SelectItem>
                                                <SelectItem value="MINOR_NC">{t("findingDialog.types.minorNc")}</SelectItem>
                                                <SelectItem value="MAJOR_NC">{t("findingDialog.types.majorNc")}</SelectItem>
                                                <SelectItem value="OPPORTUNITY">{t("findingDialog.types.opportunity")}</SelectItem>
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
                                        <FormLabel>{t("findingDialog.labels.status")}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t("findingDialog.placeholders.status")} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="OPEN">{t("findingDialog.statuses.open")}</SelectItem>
                                                <SelectItem value="IN_PROGRESS">{t("findingDialog.statuses.inProgress")}</SelectItem>
                                                <SelectItem value="CLOSED">{t("findingDialog.statuses.closed")}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("findingDialog.labels.description")}</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder={t("findingDialog.placeholders.description")} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Control selector */}
                        <div className="space-y-2">
                            <FormLabel className="flex items-center gap-2">
                                <Shield className="h-4 w-4" />
                                {t("findingDialog.labels.control")}
                            </FormLabel>
                            {selectedControl && (
                                <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md">
                                    <Badge variant="secondary" className="text-xs">
                                        {selectedControl.id}
                                    </Badge>
                                    <span className="text-sm truncate">{selectedControl.title}</span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="ml-auto h-6 px-2"
                                        onClick={() => form.setValue("control_id", "", { shouldDirty: true })}
                                    >
                                        {t("findingDialog.removeControl")}
                                    </Button>
                                </div>
                            )}
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t("findingDialog.placeholders.control")}
                                    className="pl-9"
                                    value={controlSearch}
                                    onChange={(e) => setControlSearch(e.target.value)}
                                />
                            </div>
                            <div className="border rounded-md max-h-[120px] overflow-y-auto">
                                {filteredControls.length === 0 ? (
                                    <div className="p-3 text-sm text-muted-foreground text-center">
                                        {controls ? t("findingDialog.noControlsFound") : t("findingDialog.loadingControls")}
                                    </div>
                                ) : (
                                    filteredControls.map(ctrl => {
                                        const isSelected = form.watch("control_id") === ctrl.id
                                        return (
                                            <div
                                                key={ctrl.id}
                                                className={`flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer hover:bg-muted/50 border-b last:border-b-0 transition-colors ${isSelected ? 'bg-primary/10' : ''}`}
                                                onClick={() => form.setValue("control_id", isSelected ? "" : ctrl.id, { shouldDirty: true })}
                                            >
                                                <span className="font-mono text-xs font-bold flex-shrink-0 w-12">{ctrl.id}</span>
                                                <span className="truncate">{ctrl.title}</span>
                                                <Badge variant="outline" className="text-[9px] ml-auto flex-shrink-0">{ctrl.domain}</Badge>
                                            </div>
                                        )
                                    })
                                )}
                            </div>
                        </div>

                        <FormField
                            control={form.control}
                            name="evidence_ref"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("findingDialog.labels.evidenceRef")}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t("findingDialog.placeholders.evidenceRef")} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="due_date"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("findingDialog.labels.dueDate")}</FormLabel>
                                    <FormControl>
                                        <Input type="date" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                {t("common.actions.cancel")}
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? t("common.states.saving") : t("findingDialog.saveFinding")}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
