import { notFound } from "next/navigation";
import { GoalsPage } from "@/features/goals/goals-page";
import { decodeGoalSegment } from "@/features/goals/lib/goal-route";

export const metadata = { title: "Goal details" };

export default async function Page({ params }: PageProps<"/goals/[plan]">) {
  const { plan } = await params;
  const key = decodeGoalSegment(plan);
  if (!key) notFound();
  return <GoalsPage planKey={key} />;
}
