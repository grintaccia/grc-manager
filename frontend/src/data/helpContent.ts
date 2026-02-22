// Wrapper that selects the correct locale for help content
import i18next from 'i18next'
import { pageHelp as pageHelpIT, tooltips as tooltipsIT } from './helpContent.it'
import { pageHelp as pageHelpEN, tooltips as tooltipsEN } from './helpContent.en'

export type { PageHelpContent, TooltipHelpContent } from './helpContent.it'

export function getPageHelp() {
    return i18next.language?.startsWith('en') ? pageHelpEN : pageHelpIT
}

export function getTooltips() {
    return i18next.language?.startsWith('en') ? tooltipsEN : tooltipsIT
}
