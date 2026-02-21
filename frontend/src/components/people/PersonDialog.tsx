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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Person } from "@/types"

const formSchema = z.object({
    email: z.string().email("Invalid email address."),
    full_name: z.string().min(2, "Name must be at least 2 characters."),
    department: z.string().optional(),
    job_title: z.string().optional(),
    manager_email: z.string().email("Invalid email.").optional().or(z.literal("")),
    is_privileged: z.enum(["true", "false"]),
    status: z.enum(["active", "inactive"]),
})

interface PersonDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    person?: Person
    onSubmit: (values: any) => void
    isLoading?: boolean
}

export function PersonDialog({ open, onOpenChange, person, onSubmit, isLoading }: PersonDialogProps) {
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            email: person?.email || "",
            full_name: person?.full_name || "",
            department: person?.department || "",
            job_title: person?.job_title || "",
            manager_email: person?.manager_email || "",
            is_privileged: person?.is_privileged ? "true" : "false",
            status: person?.status === "inactive" ? "inactive" : "active",
        },
    })

    useEffect(() => {
        if (open) {
            form.reset({
                email: person?.email || "",
                full_name: person?.full_name || "",
                department: person?.department || "",
                job_title: person?.job_title || "",
                manager_email: person?.manager_email || "",
                is_privileged: person?.is_privileged ? "true" : "false",
                status: person?.status === "inactive" ? "inactive" : "active",
            })
        }
    }, [open, person, form])

    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        const cleaned = {
            email: values.email,
            full_name: values.full_name,
            department: values.department || undefined,
            job_title: values.job_title || undefined,
            manager_email: values.manager_email || undefined,
            is_privileged: values.is_privileged === "true",
            status: values.status,
        }
        onSubmit(cleaned)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>{person ? "Edit Person" : "Add New Person"}</DialogTitle>
                    <DialogDescription>
                        {person ? "Update the person's details." : "Add a new person to the directory."}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="full_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Full Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="John Doe" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email</FormLabel>
                                        <FormControl>
                                            <Input placeholder="john@example.com" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="department"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Department</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Engineering" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="job_title"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Job Title</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Software Engineer" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="manager_email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Manager Email</FormLabel>
                                    <FormControl>
                                        <Input placeholder="manager@example.com" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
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
                                                <SelectItem value="active">Active</SelectItem>
                                                <SelectItem value="inactive">Inactive</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="is_privileged"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Privileged</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="true">Yes</SelectItem>
                                                <SelectItem value="false">No</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? "Saving..." : "Save Person"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
