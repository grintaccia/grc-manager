import { useEffect, useState, useMemo } from "react"
import { useForm } from "react-hook-form"
import { useQuery } from "@tanstack/react-query"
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
    code: z.string().min(1, "Code is required."),
    title: z.string().min(2, "Title must be at least 2 characters."),
    type: z.string().min(1, "Type is required."),
    status: z.enum(["DRAFT", "REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"]),
    version: z.string().min(1, "Version is required."),
    google_drive_url: z.string().url("Invalid URL.").optional().or(z.literal("")),
    reviewer_email: z.string().email("Invalid email.").optional().or(z.literal("")),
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
        { label: "Submit for Review", target: "REVIEW", icon: Send },
    ],
    REVIEW: [
        { label: "Approve", target: "APPROVED", icon: CheckCircle2 },
        { label: "Return to Draft", target: "DRAFT", icon: RotateCcw, variant: "outline" },
    ],
    APPROVED: [
        { label: "Publish", target: "PUBLISHED", icon: Send },
    ],
    PUBLISHED: [],
    ARCHIVED: [
        { label: "Reactivate", target: "DRAFT", icon: RotateCcw, variant: "outline" },
    ],
}

export function DocumentDialog({ open, onOpenChange, document, onSubmit, isLoading }: DocumentDialogProps) {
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
                    <DialogTitle>{document ? "Edit Document" : "Add New Document"}</DialogTitle>
                    <DialogDescription>
                        {document ? "Update the document details." : "Add a new policy or procedure."}
                    </DialogDescription>
                </DialogHeader>

                {/* Review workflow info banner (editing only) */}
                {document && (
                    <div className="space-y-2">
                        {document.reviewed_by && (
                            <div className="text-xs bg-green-500/10 border border-green-500/20 rounded-md px-3 py-2 flex items-center gap-2">
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                                <span>
                                    Approved by <strong>{document.reviewed_by}</strong>
                                    {document.reviewed_at && (
                                        <> on {new Date(document.reviewed_at).toLocaleDateString()}</>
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
                                        {action.label}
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
                                        <FormLabel>Code</FormLabel>
                                        <FormControl>
                                            <Input placeholder="POL-001" {...field} />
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
                                            <FormLabel>Title</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Information Security Policy" {...field} />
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
                                        <FormLabel>Type</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="Policy">Policy</SelectItem>
                                                <SelectItem value="Procedure">Procedure</SelectItem>
                                                <SelectItem value="Standard">Standard</SelectItem>
                                                <SelectItem value="Guideline">Guideline</SelectItem>
                                                <SelectItem value="Template">Template</SelectItem>
                                                <SelectItem value="Record">Record</SelectItem>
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
                                                <SelectItem value="DRAFT">Draft</SelectItem>
                                                <SelectItem value="REVIEW">In Review</SelectItem>
                                                <SelectItem value="APPROVED">Approved</SelectItem>
                                                <SelectItem value="PUBLISHED">Published</SelectItem>
                                                <SelectItem value="ARCHIVED">Archived</SelectItem>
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
                                        <FormLabel>Version</FormLabel>
                                        <FormControl>
                                            <Input placeholder="1.0" {...field} />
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
                                        <FormLabel>Assigned Reviewer</FormLabel>
                                        <FormControl>
                                            <Input placeholder="reviewer@example.com" {...field} />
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
                                        <FormLabel>Next Review Date</FormLabel>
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
                                    <FormLabel>Google Drive URL</FormLabel>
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
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Document description..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Linked Annex A Controls Multi-Select */}
                        <div className="space-y-2">
                            <FormLabel className="flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                Linked Annex A Controls
                            </FormLabel>
                            <p className="text-xs text-muted-foreground">
                                Select the ISO 27001 controls this document supports or addresses.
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
                                    placeholder="Search controls (e.g. A.5.1 or 'Access')"
                                    className="pl-9"
                                    value={controlSearch}
                                    onChange={(e) => setControlSearch(e.target.value)}
                                />
                            </div>

                            {/* Scrollable control list */}
                            <div className="border rounded-md max-h-[160px] overflow-y-auto">
                                {filteredControls.length === 0 ? (
                                    <div className="p-3 text-sm text-muted-foreground text-center">
                                        {controls ? "No controls match your search" : "Loading controls..."}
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
                                {selectedControlIds.length} control{selectedControlIds.length !== 1 ? 's' : ''} linked
                            </p>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? "Saving..." : "Save Document"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
