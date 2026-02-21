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
import { NonConformity } from "@/types"

const formSchema = z.object({
    title: z.string().min(2, "Title must be at least 2 characters."),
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

interface NCDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    nc?: NonConformity
    onSubmit: (values: any) => void
    isLoading?: boolean
}

export function NCDialog({ open, onOpenChange, nc, onSubmit, isLoading }: NCDialogProps) {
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
                        {nc ? `Edit ${nc.nc_number}` : "New Non-Conformity"}
                    </DialogTitle>
                    <DialogDescription>
                        {nc ? "Update the non-conformity and CAPA details." : "Record a new non-conformity with corrective/preventive actions."}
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
                                        <Input placeholder="Non-conformity title" {...field} />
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
                                        <FormLabel>Severity</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select severity" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="MINOR">Minor</SelectItem>
                                                <SelectItem value="MAJOR">Major</SelectItem>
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
                                                <SelectItem value="OPEN">Open</SelectItem>
                                                <SelectItem value="INVESTIGATION">Investigation</SelectItem>
                                                <SelectItem value="ACTION_PLANNED">Action Planned</SelectItem>
                                                <SelectItem value="ACTION_IMPLEMENTED">Action Implemented</SelectItem>
                                                <SelectItem value="VERIFIED">Verified</SelectItem>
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
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Describe the non-conformity..." {...field} />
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
                                        <FormLabel>Responsible</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Assigned person" {...field} />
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
                                        <FormLabel>Due Date</FormLabel>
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
                            <h4 className="text-sm font-semibold mb-3">Root Cause Analysis & CAPA</h4>

                            <div className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="root_cause"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Root Cause</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Identified root cause of the non-conformity..." {...field} />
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
                                            <FormLabel>Corrective Action</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Actions to correct the non-conformity..." {...field} />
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
                                            <FormLabel>Preventive Action</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Actions to prevent recurrence..." {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? "Saving..." : "Save Non-Conformity"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
