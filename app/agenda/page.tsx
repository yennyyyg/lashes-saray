import AgendaClient from "./AgendaClient";

export default async function AgendaPage({
  searchParams,
}: {
  searchParams?: Promise<{ service?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const initialService = typeof sp.service === "string" ? sp.service : "";

  return <AgendaClient initialService={initialService} />;
}