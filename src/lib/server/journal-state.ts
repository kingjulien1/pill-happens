import type { AppData } from "@/lib/domain";
import { withCurrentMedicationDetails } from "@/features/medications/lib/medication-history";
import {
  applyCompensanIconUpdate,
  needsCompensanIconUpdate,
} from "@/features/medications/lib/compensan-appearance";
import {
  applyTramalIconUpdate,
  needsTramalIconUpdate,
} from "@/features/medications/lib/tramal-appearance";
import type { JournalRepository } from "./journal-repository";

import { migrateSubstances, needsSubstanceMigration, trackMedicationLinks } from "./substance-library";

type StateRepository = Pick<JournalRepository, "readState" | "mutateState">;

function applyAppearanceUpdates(state: AppData) {
  applyCompensanIconUpdate(state);
  applyTramalIconUpdate(state);
}

/** State and backup reads immediately include edits made before this policy. */
export async function readJournalState(
  repository: StateRepository,
  journalId: string,
): Promise<AppData> {
  const state = await repository.readState(journalId);
  if (needsCompensanIconUpdate(state) || needsTramalIconUpdate(state) || needsSubstanceMigration(state))
    return withCurrentMedicationDetails(
      await repository.mutateState(journalId, current => {
        applyAppearanceUpdates(current);
        migrateSubstances(current);
      }),
    );
  return withCurrentMedicationDetails(state);
}

/**
 * Reconcile within the repository's existing atomic write, including every retry.
 * No medication edit can be saved separately from its linked intake updates.
 */
export function mutateJournalState(
  repository: StateRepository,
  journalId: string,
  mutate: (state: AppData) => void,
): Promise<AppData> {
  return repository.mutateState(journalId, (state) => {
    applyAppearanceUpdates(state);
    state.intakes = withCurrentMedicationDetails(state).intakes;
    migrateSubstances(state);
    const syncLinks = trackMedicationLinks(state);
    mutate(state);
    syncLinks();
    state.intakes = withCurrentMedicationDetails(state).intakes;
  });
}
