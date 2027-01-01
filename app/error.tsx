"use client";
import { BrandLogo } from "@/components/BrandLogo";
import Link from "next/link";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="route-state"><BrandLogo /><div role="alert"><h1>This page could not be displayed.</h1><p>Try the page again, or return to a learning area. This recovery screen does not clear your device-local notes and progress.</p></div><div className="route-state-actions"><button className="button primary" type="button" onClick={reset}>Try again</button><Link className="button secondary" href="/courses">Courses</Link><Link className="button secondary" href="/dashboard">Dashboard and backup</Link><Link className="button quiet" href="/">Home</Link></div></main>;
}
