import type {APIRoute} from 'astro'
import changelog from '#react-image/CHANGELOG.md?raw'

/** The changelog as Markdown. `starlight-md-txt` covers only the docs pages. */
export const GET: APIRoute = () => new Response(changelog)
