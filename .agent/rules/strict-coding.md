---
description: Strict Coding Rules for SafePath
---
# SafePath Domain-Driven Design & Coding Rules

1. **Strict Typing:** All data payloads must have an interface defined in `/src/domain`. NEVER use `any` or `unknown` for API responses, use `Zod` or explicit TS interfaces.
2. **TSDoc:** Every function or complex component must have exactly a one-sentence TSDoc comment explaining its domain purpose. 
3. **DRY:** Extract common UI patterns (like the high-contrast "Panic" styling) into Shadcn variants or a centralized Tailwind configuration rather than rewriting classes.
4. **Latency:** Ensure React components handling real-time API (Gemini streaming) use `useRef` where appropriate to avoid unnecessary re-renders when chunks arrive.
