import { LayoutGrid, List } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ViewToggleProps {
    view: "grid" | "list"
    onViewChange: (view: "grid" | "list") => void
}

export function ViewToggle({ view, onViewChange }: ViewToggleProps) {
    return (
        <div className="flex items-center border rounded-md p-1 bg-muted/20">
            <Button
                variant={view === "grid" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                onClick={() => onViewChange("grid")}
                title="Grid view"
            >
                <LayoutGrid className="h-4 w-4" />
                <span className="sr-only">Grid view</span>
            </Button>
            <Button
                variant={view === "list" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                onClick={() => onViewChange("list")}
                title="List view"
            >
                <List className="h-4 w-4" />
                <span className="sr-only">List view</span>
            </Button>
        </div>
    )
}
