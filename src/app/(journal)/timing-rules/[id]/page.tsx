import { TimingRuleDetail } from "@/features/timing-rules/timing-pages";
export const metadata = { title: "Timing rule" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TimingRuleDetail key={id} id={id} />;
}
