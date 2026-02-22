import { useEffect } from "react"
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
import { NonConformity } from "@/types"

const formSchema = z.object({
    title: z.string().min(2, "Il titolo deve avere almeno 2 caratteri."),
    description: z.string().optional(),
    severity: z.enum(["MINOR", "MAJOR"]),
    status: z.enum(["OPEN", "INVESTIGATION", "ACTION_PLANNED", "ACTION_IMPLEMENTED", "VERIFIED", "CLOSED"]),
    finding_id: z.coerce.number().optional(),
    root_cause: z.string().optional(),
    corrective_action: z.string().optional(),
    preventive_action: z.string().optional(),
    responsible: z.string().optional(),
    due_date: z.string().optional(),
})

const SEVERITY_OPTIONS = [
    { value: "MINOR", label: "ncDialog.severityOptions.minor" },
    { value: "MAJOR", label: "ncDialog.severityOptions.major" },
]

const STATUS_OPTIONS = [
    { value: "OPEN", label: "ncDialog.statusOptions.open" },
    { value: "INVESTIGATION", label: "ncDialog.statusOptions.investigation" },
    { value: "ACTION_PLANNED", label: "ncDialog.statusOptions.actionPlanned" },
    { value: "ACTION_IMPLEMENTED", label: "ncDialog.statusOptions.actionImplemented" },
    { value: "VERIFIED", label: "ncDialog.statusOptions.verified" },
    { value: "CLOSED", label: "ncDialog.statusOptions.closed" },
]

interface NCDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    nc?: NonConformity
    onSubmit: (values: any) => void
    isLoading?: boolean
}

export function NCDialog({ open, onOpenChange, nc, onSubmit, isLoading }: NCDialogProps) {
    const { t } = useTranslation()
    const toDateInput = (v?: string) => {
        if (!v) return ""
        return v.slice(0, 10)
    }

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: nc?.title || "",
            description: nc?.description || "",
            severity: nc?.severity || "MINOR",
            status: nc?.status || "OPEN",
            finding_id: nc?.finding_id || undefined,
            root_cause: nc?.root_cause || "",
            corrective_action: nc?.corrective_action || "",
            preventive_action: nc?.preventive_action || "",
            responsible: nc?.responsible || "",
            due_date: toDateInput(nc?.due_date),
        },
    })

    useEffect(() => {
        if (open) {
            form.reset({
                title: nc?.title || "",
                description: nc?.description || "",
                severity: nc?.severity || "MINOR",
                status: nc?.status || "OPEN",
                finding_id: nc?.finding_id || undefined,
                root_cause: nc?.root_cause || "",
                corrective_action: nc?.corrective_action || "",
                preventive_action: nc?.preventive_action || "",
                responsible: nc?.responsible || "",
                due_date: toDateInput(nc?.due_date),
            })
        }
    }, [open, nc, form])

    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        const cleaned = {
            ...values,
            description: values.description || undefined,
            finding_id: values.finding_id || undefined,
            root_cause: values.root_cause || undefined,
            corrective_action: values.corrective_action || undefined,
            preventive_action: values.preventive_action || undefined,
            responsible: values.responsible || undefined,
            due_date: values.due_date || undefined,
        }
        onSubmit(cleaned)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {nc ? t("ncDialog.editTitle", { ncNumber: nc.nc_number }) : t("ncDialog.createTitle")}
                    </DialogTitle>
                    <DialogDescription>
                        {nc ? t("ncDialog.editDescription") : t("ncDialog.createDescription")}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("ncDialog.fields.title")}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t("ncDialog.placeholders.title")} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="severity"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("ncDialog.fields.severity")}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t("ncDialog.placeholders.severity")} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {SEVERITY_OPTIONS.map(opt => (
                                                    <SelectItem key={opt.value} value={opt.value}>{t(opt.label)}</SelectItem>
                                                ))}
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
                                        <FormLabel>{t("ncDialog.fields.status")}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t("ncDialog.placeholders.status")} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {STATUS_OPTIONS.map(opt => (
                                                    <SelectItem key={opt.value} value={opt.value}>{t(opt.label)}</SelectItem>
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
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("ncDialog.fields.description")}</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder={t("ncDialog.placeholders.description")} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="responsible"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("ncDialog.fields.responsible")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("ncDialog.placeholders.responsible")} {...field} />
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
                                        <FormLabel>{t("ncDialog.fields.dueDate")}</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {/* CAPA Section */}
                        <div className="border-t pt-4">
                            <h4 className="text-sm font-semibold mb-3">{t("ncDialog.capaSection.title")}</h4>

                            <div className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="root_cause"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("ncDialog.fields.rootCause")}</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder={t("ncDialog.placeholders.rootCause")} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="corrective_action"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("ncDialog.fields.correctiveAction")}</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder={t("ncDialog.placeholders.correctiveAction")} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="preventive_action"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("ncDialog.fields.preventiveAction")}</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder={t("ncDialog.placeholders.preventiveAction")} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                {t("ncDialog.cancel")}
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? t("ncDialog.saving") : t("ncDialog.save")}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
