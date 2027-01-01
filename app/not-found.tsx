import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
export default function NotFound() { return <><SiteHeader /><main id="main-content" className="route-state"><BrandLogo /><p className="eyebrow">Not found</p><h1>We could not find that learning page.</h1><p>The course or lesson address may be incomplete. Return to the verified catalogue to choose an available course.</p><div className="route-state-actions"><Link href="/courses" className="button primary inline-button">Browse all courses</Link><Link href="/dashboard" className="button secondary">Open dashboard</Link><Link href="/" className="button quiet">Home</Link></div></main><SiteFooter /></>; }
