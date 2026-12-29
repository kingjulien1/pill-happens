import { redirect } from "next/navigation";

/** Keep installed shortcuts and old bookmarks working after the two journals merged. */
export default function Page() {
  redirect("/journal");
}
