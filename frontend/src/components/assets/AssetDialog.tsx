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
import { Asset, AssetType } from "@/types"

const formSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters."),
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
                    <DialogTitle>{asset ? "Edit Asset" : "Add New Asset"}</DialogTitle>
                    <DialogDescription>
                        {asset ? "Update the asset details." : "Create a new organizational asset."}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Asset name" {...field} />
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
                                    <FormLabel>Type</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select asset type" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="DATA">Data</SelectItem>
                                            <SelectItem value="HARDWARE">Hardware</SelectItem>
                                            <SelectItem value="SOFTWARE">Software</SelectItem>
                                            <SelectItem value="PEOPLE">People</SelectItem>
                                            <SelectItem value="SERVICE">Service</SelectItem>
                                            <SelectItem value="VENDOR">Vendor</SelectItem>
                                            <SelectItem value="LOCATION">Location</SelectItem>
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
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Asset description..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="space-y-2">
                            <label className="text-sm font-medium">CIA Triad Ratings (1-5)</label>
                            <div className="grid grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="confidentiality"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Confidentiality</FormLabel>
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
                                            <FormLabel className="text-xs">Integrity</FormLabel>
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
                                            <FormLabel className="text-xs">Availability</FormLabel>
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
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? "Saving..." : "Save Asset"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
