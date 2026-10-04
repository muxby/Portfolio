<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Shared portfolio navigation, footer, social links, and project rows live in SiteChrome; keep mobile-safe layout and icon treatment consistent across routes.
- Proxy the GitHub contribution SVG through the public server route so the browser never depends on third-party image embedding support.
