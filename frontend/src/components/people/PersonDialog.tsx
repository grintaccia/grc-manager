import { useEffect } from "react"
import { useTranslation } from "react-i18next"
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
    email: z.string().email("Indirizzo email non valido."),
    full_name: z.string().min(2, "Il nome deve avere almeno 2 caratteri."),
    department: z.string().optional(),
    job_title: z.string().optional(),
    manager_email: z.string().email("Email non valida.").optional().or(z.literal("")),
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
    const { t } = useTranslation()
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
                    <DialogTitle>{t(person ? "personDialog.editTitle" : "personDialog.addTitle")}</DialogTitle>
                    <DialogDescription>
                        {t(person ? "personDialog.editDescription" : "personDialog.addDescription")}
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
                                        <FormLabel>{t("personDialog.fullName")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("personDialog.fullNamePlaceholder")} {...field} />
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
                                        <FormLabel>{t("personDialog.email")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("personDialog.emailPlaceholder")} {...field} />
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
                                        <FormLabel>{t("personDialog.department")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder="IT" {...field} />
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
                                        <FormLabel>{t("personDialog.jobTitle")}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t("personDialog.jobTitlePlaceholder")} {...field} />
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
                                    <FormLabel>{t("personDialog.managerEmail")}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t("personDialog.managerEmailPlaceholder")} {...field} />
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
                                        <FormLabel>{t("personDialog.status")}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t("personDialog.statusPlaceholder")} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="active">{t("personDialog.statusActive")}</SelectItem>
                                                <SelectItem value="inactive">{t("personDialog.statusInactive")}</SelectItem>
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
                                        <FormLabel>{t("personDialog.privileged")}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="true">{t("personDialog.yes")}</SelectItem>
                                                <SelectItem value="false">{t("personDialog.no")}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                {t("common.actions.cancel")}
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? t("common.states.saving") : t("personDialog.savePerson")}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
