import { getAllManuals } from "@/lib/manuals";
import { TutorialsHub } from "@/components/tutorials/tutorials-hub";

export const dynamic = "force-dynamic";

export default async function TutoriaisPage() {
  const manuals = await getAllManuals();
  return <TutorialsHub manuals={manuals} />;
}
