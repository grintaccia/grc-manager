import { useEffect } from "react"
import { useTranslation } from 'react-i18next'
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
import { Vendor } from "@/types"

const formSchema = z.object({
    name: z.string().min(2, "Il nome deve avere almeno 2 caratteri."),
    contact_name: z.string().optional(),
    contact_email: z.string().email("Email non valida.").optional().or(z.literal("")),
    criticality: z.enum(["Low", "Medium", "High", "Critical"]),
    status: z.enum(["Active", "Inactive"]),
    contract_start: z.string().optional(),
    contract_end: z.string().optional(),
    description: z.string().optional(),
})

interface VendorDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    vendor?: Vendor
    onSubmit: (values: z.infer<typeof formSchema>) => void
    isLoading?: boolean
}

export function VendorDialog({ open, onOpenChange, vendor, onSubmit, isLoading }: VendorDialogProps) {
    const { t } = useTranslation()
    const toDateInput = (v?: string) => {
        if (!v) return ""
        return v.slice(0, 10) // "2026-01-15T00:00:00" → "2026-01-15"
    }

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: vendor?.name || "",
            contact_name: vendor?.contact_name || "",
            contact_email: vendor?.contact_email || "",
            criticality: vendor?.criticality || "Low",
            status: vendor?.status || "Active",
            contract_start: toDateInput(vendor?.contract_start),
            contract_end: toDateInput(vendor?.contract_end),
            description: vendor?.description || "",
        },
    })

    useEffect(() => {
        if (open) {
            form.reset({
                name: vendor?.name || "",
                contact_name: vendor?.contact_name || "",
                contact_email: vendor?.contact_email || "",
                criticality: vendor?.criticality || "Low",
                status: vendor?.status || "Active",
                contract_start: toDateInput(vendor?.contract_start),
                contract_end: toDateInput(vendor?.contract_end),
                description: vendor?.description || "",
            })
        }
    }, [open, vendor, form])

    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        const cleaned = {
            ...values,
            contact_name: values.contact_name || undefined,
            contact_email: values.contact_email || undefined,
            contract_start: values.contract_start || undefined,
            contract_end: values.contract_end || undefined,
            description: values.description || undefined,
        }
        onSubmit(cleaned)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>{vendor ? t('vendorDialog.editTitle') : t('vendorDialog.addTitle')}</DialogTitle>
                    <DialogDescription>
                        {vendor ? t('vendorDialog.editDescription') : t('vendorDialog.addDescription')}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('vendorDialog.name')}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t('vendorDialog.namePlaceholder')} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="contact_name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('vendorDialog.contactName')}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t('vendorDialog.contactNamePlaceholder')} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="contact_email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('vendorDialog.contactEmail')}</FormLabel>
                                        <FormControl>
                                            <Input placeholder={t('vendorDialog.contactEmailPlaceholder')} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="criticality"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('vendorDialog.criticality')}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('vendorDialog.criticalityPlaceholder')} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="Low">{t('vendorDialog.criticalityLow')}</SelectItem>
                                                <SelectItem value="Medium">{t('vendorDialog.criticalityMedium')}</SelectItem>
                                                <SelectItem value="High">{t('vendorDialog.criticalityHigh')}</SelectItem>
                                                <SelectItem value="Critical">{t('vendorDialog.criticalityCritical')}</SelectItem>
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
                                        <FormLabel>{t('vendorDialog.status')}</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('vendorDialog.statusPlaceholder')} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="Active">{t('vendorDialog.statusActive')}</SelectItem>
                                                <SelectItem value="Inactive">{t('vendorDialog.statusInactive')}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="contract_start"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('vendorDialog.contractStart')}</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="contract_end"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('vendorDialog.contractEnd')}</FormLabel>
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
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('vendorDialog.description')}</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder={t('vendorDialog.descriptionPlaceholder')} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                {t('common.actions.cancel')}
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? t('common.states.saving') : t('vendorDialog.saveVendor')}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
