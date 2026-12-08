import { GoalsPage } from "@/features/goals/goals-page";
import { notFound, redirect } from "next/navigation";
import { goalHref } from "@/features/goals/lib/goal-target";
import { validGoalPlanKey } from "@/features/goals/lib/goal-route";
import { isValidDayKey } from "@/lib/domain";

export const metadata = { title: "Your Goals" };

export default async function Page({ searchParams }: PageProps<"/goals">) {
  const query = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  const key = first(query.plan) ?? first(query.medication);
  if (key !== undefined) {
    if (!validGoalPlanKey(key)) notFound();
    const day = first(query.day);
    redirect(goalHref(key, day && isValidDayKey(day) ? day : undefined));
  }
  return <GoalsPage />;
}
