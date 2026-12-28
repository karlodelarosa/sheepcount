// app/ministries/[id]/page.tsx
// This is the Server Component wrapper for the dynamic route.

import { MinistryDetailPage } from "./index";

interface MinistryPageProps {
  searchParams: Promise<{ tab?: string }>;
  params: Promise<{
    id: string;
  }>;
}

export default async function MinistryPage({
  params,
  searchParams,
}: MinistryPageProps) {
  const { id } = await params;
  const { tab } = await searchParams;
  return (
    <MinistryDetailPage
      key={id}
      ministryId={id}
      initialTab={tab === "teams" || tab === "roles" ? tab : "members"}
    />
  );
}
