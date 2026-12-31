import { api, ApiError, jsonBody } from "@/lib/server/api";
import { DailyCheckInSaveError } from "@/lib/server/daily-check-ins";
import {
  detailEdit,
  saveCheckInDetail,
} from "@/lib/server/journal-check-in-detail";
import { mutateStateWithUndo } from "@/lib/server/store";

export const runtime = "nodejs";
export function POST(request: Request) {
  return api(
    request,
    async () => {
      const edit = detailEdit.parse(
        await jsonBody(request, { maxBytes: 16_384 }),
      );
      const now = new Date();
      try {
        return await mutateStateWithUndo(
          () => ({ kind: "check-in", day: edit.day, period: edit.period }),
          (state) => saveCheckInDetail(state, edit, now),
        );
      } catch (error) {
        if (error instanceof DailyCheckInSaveError)
          throw new ApiError(error.status, error.message);
        throw error;
      }
    },
    { mutation: true },
  );
}
