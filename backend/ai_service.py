"""
AI service for policy drafting — hybrid approach.

- **Smart templates** (always available): fills placeholders with organization context
- **OpenAI enhancement** (optional): uses GPT to customize/expand the policy based on
  organization-specific context when OPENAI_API_KEY is configured.
"""

from __future__ import annotations

import logging
from typing import Optional

from policy_templates import PolicyTemplate, get_template
from runtime_settings import get_setting

logger = logging.getLogger(__name__)


# ── Template-based generation (always works) ─────────────────────────

def render_template(template: PolicyTemplate, context: dict[str, str]) -> str:
    """Fill placeholders in a template and return Markdown-formatted text."""
    lines: list[str] = []
    lines.append(f"# {template.title}\n")
    lines.append(f"*Riferimento ISO 27001: {template.iso_ref}*\n")

    for section in template.sections:
        lines.append(f"## {section.heading}\n")
        body = section.body
        # Replace placeholders like {org_name}, {scope}
        for key, value in context.items():
            body = body.replace(f"{{{key}}}", value)
        lines.append(body)
        lines.append("")  # blank line between sections

    return "\n".join(lines)


# ── OpenAI-enhanced generation (optional) ────────────────────────────

def _is_ai_available() -> bool:
    """Check if OpenAI API key is configured (DB or env)."""
    return bool(get_setting("openai_api_key"))


async def enhance_with_ai(
    template: PolicyTemplate,
    base_text: str,
    context: dict[str, str],
) -> str:
    """Use OpenAI to enhance/customize the template-based draft.

    Returns the enhanced text, or the original base_text if AI fails.
    """
    if not _is_ai_available():
        return base_text

    try:
        from openai import AsyncOpenAI

        client = AsyncOpenAI(api_key=get_setting("openai_api_key"))

        org_name = context.get("org_name", "l'organizzazione")
        scope = context.get("scope", "")
        industry = context.get("industry", "")

        system_prompt = (
            "Sei un consulente esperto ISO 27001 che aiuta PMI italiane a scrivere "
            "documenti per la certificazione. Il tuo compito e' migliorare e personalizzare "
            "una bozza di policy/procedura, mantenendo:\n"
            "- Lingua italiana\n"
            "- Tono formale ma accessibile per una PMI\n"
            "- Riferimenti ISO 27001:2022 corretti\n"
            "- Struttura in sezioni con heading Markdown (##)\n"
            "- Contenuto pratico e concreto, non generico\n\n"
            "NON aggiungere disclaimers o commenti. Restituisci SOLO il documento migliorato."
        )

        user_prompt = (
            f"Migliora e personalizza questa bozza di '{template.title}' per "
            f"l'organizzazione '{org_name}'.\n"
        )
        if scope:
            user_prompt += f"Ambito ISMS: {scope}\n"
        if industry:
            user_prompt += f"Settore: {industry}\n"
        user_prompt += (
            f"\nRiferimento ISO: {template.iso_ref}\n"
            f"Controlli collegati: {', '.join(template.related_controls)}\n\n"
            f"--- BOZZA DA MIGLIORARE ---\n\n{base_text}"
        )

        response = await client.chat.completions.create(
            model=get_setting("openai_model", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.4,
            max_tokens=4096,
        )

        result = response.choices[0].message.content
        if result and len(result) > 100:
            return result
        else:
            logger.warning("OpenAI returned empty/short response, using template")
            return base_text

    except Exception as e:
        logger.error(f"OpenAI enhancement failed: {e}")
        return base_text


# ── Public API ───────────────────────────────────────────────────────

async def generate_policy(
    template_id: str,
    context: dict[str, str],
    use_ai: bool = False,
) -> dict:
    """Generate a policy draft.

    Returns dict with: title, content, iso_ref, doc_type, related_controls,
    ai_enhanced (bool).
    """
    template = get_template(template_id)
    if template is None:
        raise ValueError(f"Template '{template_id}' not found")

    # Step 1: Always generate template-based draft
    base_text = render_template(template, context)

    # Step 2: Optionally enhance with AI
    ai_enhanced = False
    if use_ai and _is_ai_available():
        content = await enhance_with_ai(template, base_text, context)
        ai_enhanced = content != base_text
    else:
        content = base_text

    return {
        "title": template.title,
        "content": content,
        "iso_ref": template.iso_ref,
        "doc_type": template.doc_type,
        "related_controls": template.related_controls,
        "ai_enhanced": ai_enhanced,
        "ai_available": _is_ai_available(),
    }
