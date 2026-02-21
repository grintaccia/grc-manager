import { useEffect } from "react"
import { useForm } from "react-hook-form"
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
import { AuditSummary } from "@/types"

const formSchema = z.object({
    title: z.string().min(2, "Title must be at least 2 characters."),
    audit_type: z.enum(["INTERNAL", "EXTERNAL"]),
    status: z.enum(["PLANNED", "IN_PROGRESS", "COMPLETED", "CLOSED"]),
    scope: z.string().optional(),
    lead_auditor: z.string().optional(),
    objectives: z.string().optional(),
    planned_start: z.string().optional(),
    planned_end: z.string().optional(),
    actual_start: z.string().optional(),
    actual_end: z.string().optional(),
    conclusion: z.string().optional(),
})

interface AuditDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    audit?: AuditSummary
    onSubmit: (values: z.infer<typeof formSchema>) => void
    isLoading?: boolean
}

export function AuditDialog({ open, onOpenChange, audit, onSubmit, isLoading }: AuditDialogProps) {
    const toDateInput = (v?: string) => {
        if (!v) return ""
        return v.slice(0, 10)
    }

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: audit?.title || "",
            audit_type: audit?.audit_type || "INTERNAL",
            status: audit?.status || "PLANNED",
            scope: audit?.scope || "",
            lead_auditor: audit?.lead_auditor || "",
            objectives: audit?.objectives || "",
            planned_start: toDateInput(audit?.planned_start),
            planned_end: toDateInput(audit?.planned_end),
            actual_start: toDateInput(audit?.actual_start),
            actual_end: toDateInput(audit?.actual_end),
            conclusion: audit?.conclusion || "",
        },
    })

    useEffect(() => {
        if (open) {
            form.reset({
                title: audit?.title || "",
                audit_type: audit?.audit_type || "INTERNAL",
                status: audit?.status || "PLANNED",
                scope: audit?.scope || "",
                lead_auditor: audit?.lead_auditor || "",
                objectives: audit?.objectives || "",
                planned_start: toDateInput(audit?.planned_start),
                planned_end: toDateInput(audit?.planned_end),
                actual_start: toDateInput(audit?.actual_start),
                actual_end: toDateInput(audit?.actual_end),
                conclusion: audit?.conclusion || "",
            })
        }
    }, [open, audit, form])

    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        const cleaned = {
            ...values,
            scope: values.scope || undefined,
            lead_auditor: values.lead_auditor || undefined,
            objectives: values.objectives || undefined,
            planned_start: values.planned_start || undefined,
            planned_end: values.planned_end || undefined,
            actual_start: values.actual_start || undefined,
            actual_end: values.actual_end || undefined,
            conclusion: values.conclusion || undefined,
        }
        onSubmit(cleaned)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{audit ? "Edit Audit" : "Plan New Audit"}</DialogTitle>
                    <DialogDescription>
                        {audit ? "Update the audit details." : "Create a new internal or external audit."}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Title</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Internal Audit Q1 2026" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="audit_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Type</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="INTERNAL">Internal</SelectItem>
                                                <SelectItem value="EXTERNAL">External</SelectItem>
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
                                        <FormLabel>Status</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select status" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="PLANNED">Planned</SelectItem>
                                                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                                                <SelectItem value="COMPLETED">Completed</SelectItem>
                                                <SelectItem value="CLOSED">Closed</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="lead_auditor"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Lead Auditor</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Name of the lead auditor" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="scope"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Scope</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Audit scope and boundaries..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="objectives"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Objectives</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Audit objectives..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="planned_start"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Planned Start</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="planned_end"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Planned End</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="actual_start"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Actual Start</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="actual_end"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Actual End</FormLabel>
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
                            name="conclusion"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Conclusion</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Audit conclusion and summary..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? "Saving..." : "Save Audit"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
