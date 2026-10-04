# Mobile responsiveness and premium link icons

## What will change
- Rework the fixed header into a compact mobile-safe grid so the logo, navigation, and contact action never collide or overflow.
- Scale hero typography, portrait, spacing, and decorative elements for narrow screens while preserving the overlapping-panel effect.
- Make pinned text sections use viewport-safe heights and smaller responsive type so every line fits cleanly before the next panel overlaps.
- Tighten project, experience, education, contact, and footer layouts for phone widths, including long titles and the email address.
- Replace plain CV, GitHub, LinkedIn, and email text links with polished icon-and-label links using recognizable brand icons and accessible labels.
- Keep desktop styling, Lenis smooth scrolling, and the existing gray-to-red-to-filled text behavior intact.

## Verification
- Check the homepage, Projects page, and Education page at the current 393×852 mobile size.
- Scroll through the pinned and overlapping sections to confirm no clipping, horizontal overflow, or unreadable overlap.
- Confirm all external links remain clickable and keyboard accessible, then check the latest preview build status.

## Technical details
- Use the existing semantic color tokens and responsive Tailwind utilities.
- Use the existing icon library for GitHub, LinkedIn, file/CV, mail, and external-link symbols.
- Add small mobile-only CSS adjustments for sticky panel sizing and reduced-motion behavior where needed.
