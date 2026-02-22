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
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Asset, AssetType } from "@/types"

const formSchema = z.object({
    name: z.string().min(2, "Il nome deve avere almeno 2 caratteri."),
    type: z.enum(["DATA", "HARDWARE", "SOFTWARE", "PEOPLE", "SERVICE", "VENDOR", "LOCATION"]),
    description: z.string().optional(),
    confidentiality: z.coerce.number().min(1).max(5),
    integrity: z.coerce.number().min(1).max(5),
    availability: z.coerce.number().min(1).max(5),
})

interface AssetDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    asset?: Asset
    onSubmit: (values: z.infer<typeof formSchema>) => void
    isLoading?: boolean
}

export function AssetDialog({ open, onOpenChange, asset, onSubmit, isLoading }: AssetDialogProps) {
    const { t } = useTranslation()
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: asset?.name || "",
            type: asset?.type || "DATA",
            description: asset?.description || "",
            confidentiality: asset?.confidentiality || 1,
            integrity: asset?.integrity || 1,
            availability: asset?.availability || 1,
        },
    })

    useEffect(() => {
        if (open) {
            form.reset({
                name: asset?.name || "",
                type: asset?.type || "DATA",
                description: asset?.description || "",
                confidentiality: asset?.confidentiality || 1,
                integrity: asset?.integrity || 1,
                availability: asset?.availability || 1,
            })
        }
    }, [open, asset, form])

    const handleSubmit = (values: z.infer<typeof formSchema>) => {
        onSubmit(values)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>{asset ? t('assetDialog.editTitle') : t('assetDialog.addTitle')}</DialogTitle>
                    <DialogDescription>
                        {asset ? t('assetDialog.editDescription') : t('assetDialog.addDescription')}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('assetDialog.name')}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t('assetDialog.namePlaceholder')} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('assetDialog.type')}</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={t('assetDialog.typePlaceholder')} />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="DATA">{t('assetDialog.types.data')}</SelectItem>
                                            <SelectItem value="HARDWARE">{t('assetDialog.types.hardware')}</SelectItem>
                                            <SelectItem value="SOFTWARE">{t('assetDialog.types.software')}</SelectItem>
                                            <SelectItem value="PEOPLE">{t('assetDialog.types.people')}</SelectItem>
                                            <SelectItem value="SERVICE">{t('assetDialog.types.service')}</SelectItem>
                                            <SelectItem value="VENDOR">{t('assetDialog.types.vendor')}</SelectItem>
                                            <SelectItem value="LOCATION">{t('assetDialog.types.location')}</SelectItem>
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
                                    <FormLabel>{t('assetDialog.description')}</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder={t('assetDialog.descriptionPlaceholder')} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="space-y-2">
                            <label className="text-sm font-medium">{t('assetDialog.ciaTriad')}</label>
                            <div className="grid grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="confidentiality"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">{t('assetDialog.confidentiality')}</FormLabel>
                                            <Select onValueChange={field.onChange} value={String(field.value)}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue />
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
                                    name="integrity"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">{t('assetDialog.integrity')}</FormLabel>
                                            <Select onValueChange={field.onChange} value={String(field.value)}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue />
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
                                    name="availability"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">{t('assetDialog.availability')}</FormLabel>
                                            <Select onValueChange={field.onChange} value={String(field.value)}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue />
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
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                {t('common.actions.cancel')}
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? t('common.states.saving') : t('assetDialog.saveAsset')}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
