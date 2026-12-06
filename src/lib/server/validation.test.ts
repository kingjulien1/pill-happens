import assert from "node:assert/strict";
import test from "node:test";
import {
  goalSchema,
  intakeSchema,
  medicationSchema,
  medicationPatchSchema,
  settingsSchema,
} from "./validation";
import {
  MEDICATION_COLORS,
  MEDICATION_ICON_NAMES,
} from "@/features/medications/lib/medication-appearance";
import { SVG_ICON_CATALOG } from "@/features/medications/lib/svg-icon-catalog";
import {
  INTAKE_ROUTES,
  INTAKE_ROUTE_VALUES,
  isIntakeRoute,
} from "@/features/intakes/lib/intake-routes";

const medicationId = "6cfa88e7-8474-4b17-a148-545fb825785b";
const intake = {
  medicationId,
  quantity: 0.25,
  takenAt: "2025-01-01T12:00:00.000Z",
  note: "",
};

test("intake routes use registered values and an omitted legacy route stays absent", () => {
  assert.deepEqual(
    INTAKE_ROUTES.map(({ value }) => value),
    [...INTAKE_ROUTE_VALUES],
  );
  assert.equal(new Set(INTAKE_ROUTE_VALUES).size, INTAKE_ROUTE_VALUES.length);
  for (const route of INTAKE_ROUTE_VALUES) {
    assert.equal(isIntakeRoute(route), true);
    assert.equal(intakeSchema.parse({ ...intake, route }).route, route);
  }
  const legacyInput = intakeSchema.parse(intake);
  assert.equal(Object.hasOwn(legacyInput, "route"), false);
  assert.equal(legacyInput.route, undefined);
});

test("unregistered or malformed intake routes are rejected rather than coerced", () => {
  for (const route of ["", "Oral", "unknown-route", null, 1, [], {}]) {
    assert.equal(isIntakeRoute(route), false);
    assert.equal(intakeSchema.safeParse({ ...intake, route }).success, false);
  }
});

test("fractional quantities are accepted and nonpositive or nonfinite values are rejected", () => {
  assert.equal(intakeSchema.parse(intake).quantity, 0.25);
  for (const quantity of [0, -1, Infinity, NaN, 10_001]) {
    assert.equal(
      intakeSchema.safeParse({ ...intake, quantity }).success,
      false,
    );
  }
});

test("intakes cannot be future-dated or carry invalid dates or medication identifiers", () => {
  const future = new Date(Date.now() + 86_400_000).toISOString();
  assert.equal(
    intakeSchema.safeParse({ ...intake, takenAt: future }).success,
    false,
  );
  assert.equal(
    intakeSchema.safeParse({ ...intake, takenAt: "2025-02-30T12:00:00Z" })
      .success,
    false,
  );
  assert.equal(
    intakeSchema.safeParse({ ...intake, medicationId: "another-user-input" })
      .success,
    false,
  );
});

test("medications require a name and preserve user-entered fractional strengths", () => {
  const medication = {
    name: "  Example  ",
    strengthMg: 0.125,
    form: "tablet",
    color: "rose",
  };
  assert.equal(medicationSchema.parse(medication).name, "Example");
  assert.equal(medicationSchema.parse(medication).strengthMg, 0.125);
  assert.equal(
    medicationSchema.safeParse({ ...medication, strengthMg: 0 }).success,
    false,
  );
  assert.equal(
    medicationSchema.safeParse({ ...medication, name: "   " }).success,
    false,
  );
});

test("active ingredients preserve Unicode and combination names while trimming surrounding whitespace", () => {
  const medication = {
    name: "Example",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
    activeIngredient: "  Amoxicillin / Clavulansäure  ",
  };
  assert.equal(
    medicationSchema.parse(medication).activeIngredient,
    "Amoxicillin / Clavulansäure",
  );
  assert.deepEqual(
    medicationPatchSchema.parse({ activeIngredient: "  Acetylsalicylsäure  " }),
    { activeIngredient: "Acetylsalicylsäure" },
  );
});

test("active ingredients stay optional and only an explicit blank patch clears an existing value", () => {
  const legacy = medicationSchema.parse({
    name: "Legacy",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
  });
  assert.equal(Object.hasOwn(legacy, "activeIngredient"), false);
  for (const patch of [{ name: "Renamed" }, { archived: true }]) {
    const parsed = medicationPatchSchema.parse(patch);
    assert.deepEqual(parsed, patch);
    assert.equal(
      Object.assign(
        { ...legacy, activeIngredient: "Existing ingredient" },
        parsed,
      ).activeIngredient,
      "Existing ingredient",
    );
  }
  for (const activeIngredient of ["", "   "]) {
    assert.equal(
      medicationSchema.parse({ ...legacy, activeIngredient }).activeIngredient,
      "",
    );
    const parsed = medicationPatchSchema.parse({ activeIngredient });
    assert.deepEqual(parsed, { activeIngredient: "" });
    assert.equal(
      Object.assign(
        { ...legacy, activeIngredient: "Existing ingredient" },
        parsed,
      ).activeIngredient,
      "",
    );
  }
});

test("active ingredients accept at most 160 trimmed characters and reject non-text values", () => {
  const medication = {
    name: "Example",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
  };
  const limit = "ä".repeat(160);
  assert.equal(
    medicationSchema.parse({ ...medication, activeIngredient: `  ${limit}  ` })
      .activeIngredient,
    limit,
  );
  assert.deepEqual(medicationPatchSchema.parse({ activeIngredient: limit }), {
    activeIngredient: limit,
  });
  for (const activeIngredient of ["a".repeat(161), null, 1, false, [], {}]) {
    assert.equal(
      medicationSchema.safeParse({ ...medication, activeIngredient }).success,
      false,
    );
    assert.equal(
      medicationPatchSchema.safeParse({ activeIngredient }).success,
      false,
    );
  }
});

test("benzodiazepine classification is optional and never inferred from medication names or symbols", () => {
  for (const name of ["Diazepam", "Alprazolam", "Bromazepam", "Example"]) {
    const medication = medicationSchema.parse({
      name,
      activeIngredient: "Diazepam",
      strengthMg: 1,
      form: "tablet",
      color: "rose",
      icon: "svg:color:diazepam",
    });
    assert.equal(Object.hasOwn(medication, "isBenzodiazepine"), false);
  }
});

test("benzodiazepine classification accepts explicit booleans and rejects coercible or malformed values", () => {
  const medication = {
    name: "Example",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
  };
  for (const isBenzodiazepine of [true, false]) {
    assert.equal(
      medicationSchema.parse({ ...medication, isBenzodiazepine })
        .isBenzodiazepine,
      isBenzodiazepine,
    );
    assert.deepEqual(medicationPatchSchema.parse({ isBenzodiazepine }), {
      isBenzodiazepine,
    });
  }
  for (const isBenzodiazepine of [null, 0, 1, "true", "false", "", [], {}]) {
    assert.equal(
      medicationSchema.safeParse({ ...medication, isBenzodiazepine }).success,
      false,
    );
    assert.equal(
      medicationPatchSchema.safeParse({ isBenzodiazepine }).success,
      false,
    );
  }
});

test("unrelated medication patches preserve a benzodiazepine flag and explicit false clears it", () => {
  const medication = {
    name: "Example",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
    isBenzodiazepine: true,
  };
  for (const patch of [
    { name: "Renamed" },
    { archived: true },
    { activeIngredient: "" },
    { icon: "🌙" },
  ]) {
    const parsed = medicationPatchSchema.parse(patch);
    assert.equal(Object.hasOwn(parsed, "isBenzodiazepine"), false);
    assert.equal(
      Object.assign({ ...medication }, parsed).isBenzodiazepine,
      true,
    );
  }
  assert.equal(
    Object.assign(
      { ...medication },
      medicationPatchSchema.parse({ isBenzodiazepine: false }),
    ).isBenzodiazepine,
    false,
  );
});

test("opioid labels remain optional and are never inferred from medication names or ingredients", () => {
  for (const name of ["Tramadol", "Morphine", "Oxycodone", "Example"]) {
    const medication = medicationSchema.parse({
      name,
      activeIngredient: "Opioid",
      strengthMg: 1,
      form: "tablet",
      color: "rose",
      icon: "pill",
    });
    assert.equal(Object.hasOwn(medication, "isOpioid"), false);
    assert.equal(Object.hasOwn(medication, "isBenzodiazepine"), false);
  }
  assert.deepEqual(medicationPatchSchema.parse({}), {});
});

test("opioid labels accept only boolean create and patch values independently of benzo labels", () => {
  const medication = {
    name: "Example",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
  };
  for (const isOpioid of [true, false]) {
    for (const isBenzodiazepine of [undefined, true, false]) {
      const flags = {
        isOpioid,
        ...(isBenzodiazepine === undefined ? {} : { isBenzodiazepine }),
      };
      const created = medicationSchema.parse({ ...medication, ...flags });
      assert.equal(created.isOpioid, isOpioid);
      assert.equal(created.isBenzodiazepine, isBenzodiazepine);
      assert.deepEqual(medicationPatchSchema.parse(flags), flags);
    }
  }
  for (const isOpioid of [null, 0, 1, "true", "false", "", [], {}]) {
    assert.equal(
      medicationSchema.safeParse({ ...medication, isOpioid }).success,
      false,
    );
    assert.equal(medicationPatchSchema.safeParse({ isOpioid }).success, false);
  }
});

test("omitted opioid patches preserve their previous value and explicit false clears only that label", () => {
  const medication = { isOpioid: true, isBenzodiazepine: true };
  for (const patch of [
    { name: "Renamed" },
    { archived: true },
    { activeIngredient: "" },
    { icon: "🌙" },
    { isBenzodiazepine: false },
  ]) {
    const parsed = medicationPatchSchema.parse(patch);
    assert.equal(Object.hasOwn(parsed, "isOpioid"), false);
    assert.equal(Object.assign({ ...medication }, parsed).isOpioid, true);
  }
  const cleared = Object.assign(
    { ...medication },
    medicationPatchSchema.parse({ isOpioid: false }),
  );
  assert.equal(cleared.isOpioid, false);
  assert.equal(cleared.isBenzodiazepine, true);
  const legacy = Object.assign(
    {},
    medicationPatchSchema.parse({ name: "Old" }),
  );
  assert.equal(Object.hasOwn(legacy, "isOpioid"), false);
});

test("medication intake defaults accept fractional quantities within the log input limits", () => {
  const medication = {
    name: "Example",
    strengthMg: 2,
    form: "tablet",
    color: "rose",
  };
  for (const defaultQuantity of [0.000001, 0.25, 0.5, 1, 10_000]) {
    const result = medicationSchema.parse({ ...medication, defaultQuantity });
    assert.equal(result.defaultQuantity, defaultQuantity);
    assert.equal(result.strengthMg, 2);
  }
  for (const defaultQuantity of [
    0,
    -1,
    0.0000001,
    10_000.1,
    Infinity,
    NaN,
    null,
    "0.5",
  ]) {
    assert.equal(
      medicationSchema.safeParse({ ...medication, defaultQuantity }).success,
      false,
    );
    assert.equal(
      medicationPatchSchema.safeParse({ defaultQuantity }).success,
      false,
    );
  }
});

test("metered-pump medications keep the manually entered mg per pump and intake default", () => {
  for (const form of ["pump", "pump-bottle", "gel-dispenser"] as const) {
    const medication = {
      name: "Synthetic metered dispenser",
      strengthMg: 2.5,
      defaultQuantity: 3,
      form,
      color: "rose",
    };
    const parsed = medicationSchema.parse(medication);
    assert.equal(parsed.form, form);
    assert.equal(parsed.strengthMg, 2.5);
    assert.equal(parsed.defaultQuantity, 3);
    assert.deepEqual(medicationPatchSchema.parse({ form }), {
      form,
    });
    assert.equal(
      medicationSchema.safeParse({ ...medication, strengthMg: undefined })
        .success,
      false,
    );
    assert.equal(
      medicationSchema.safeParse({ ...medication, form: "spray" }).success,
      false,
    );
    const recorded = intakeSchema.parse({ ...intake, quantity: 3 });
    assert.equal(recorded.quantity, 3);
    // Icon names, bottle capacity, and pump counts never supply a missing strength.
    assert.equal(Object.hasOwn(recorded, "strengthMg"), false);
  }
});

test("legacy medications and unrelated patches do not gain or reset an intake default", () => {
  const legacy = medicationSchema.parse({
    name: "Legacy",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
  });
  assert.equal(Object.hasOwn(legacy, "defaultQuantity"), false);
  assert.deepEqual(medicationPatchSchema.parse({ archived: true }), {
    archived: true,
  });
  assert.deepEqual(medicationPatchSchema.parse({ name: "Renamed" }), {
    name: "Renamed",
  });
  assert.deepEqual(medicationPatchSchema.parse({ defaultQuantity: 0.5 }), {
    defaultQuantity: 0.5,
  });
});

test("medication icon rotation accepts whole clockwise degrees and explicit upright reset", () => {
  const medication = {
    name: "Example",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
  };
  for (const iconRotation of [0, 1, 45, 90, 315, 359]) {
    assert.equal(
      medicationSchema.parse({ ...medication, iconRotation }).iconRotation,
      iconRotation,
    );
    assert.deepEqual(medicationPatchSchema.parse({ iconRotation }), {
      iconRotation,
    });
  }
  for (const iconRotation of [-1, 360, 45.5, Infinity, NaN, null, "45"]) {
    assert.equal(
      medicationSchema.safeParse({ ...medication, iconRotation }).success,
      false,
    );
    assert.equal(
      medicationPatchSchema.safeParse({ iconRotation }).success,
      false,
    );
  }
});

test("legacy medications and unrelated patches do not introduce or reset icon rotation", () => {
  const legacy = medicationSchema.parse({
    name: "Legacy",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
  });
  assert.equal(Object.hasOwn(legacy, "iconRotation"), false);
  for (const patch of [
    { name: "Renamed" },
    { archived: true },
    { icon: "🌙" },
  ]) {
    assert.deepEqual(medicationPatchSchema.parse(patch), patch);
    const edited = Object.assign({ ...legacy, iconRotation: 135 }, patch);
    assert.equal(edited.iconRotation, 135);
  }
});

test("medication validation accepts every registered color and rejects unknown colors", () => {
  const medication = { name: "Example", strengthMg: 1, form: "tablet" };
  for (const { value } of MEDICATION_COLORS) {
    assert.equal(
      medicationSchema.parse({ ...medication, color: value }).color,
      value,
    );
  }
  assert.equal(
    medicationSchema.safeParse({ ...medication, color: "unregistered" })
      .success,
    false,
  );
});

test("legacy medications omit the optional icon instead of receiving a persisted default", () => {
  for (const color of ["rose", "amber", "violet"]) {
    const result = medicationSchema.parse({
      name: "Example",
      strengthMg: 1,
      form: "tablet",
      color,
    });
    assert.equal(Object.hasOwn(result, "icon"), false);
  }
});

test("archiving and unrelated medication patches preserve emoji and local SVG icons", () => {
  const medication = {
    name: "Example",
    strengthMg: 1,
    form: "tablet",
    color: "rose",
    icon: "🌙",
  };
  for (const icon of [
    medication.icon,
    ...SVG_ICON_CATALOG.map(({ value }) => value),
  ]) {
    const archivePatch = medicationPatchSchema.parse({ archived: true });
    assert.deepEqual(archivePatch, { archived: true });
    assert.equal(
      Object.assign({ ...medication, icon }, archivePatch).icon,
      icon,
    );
    const namePatch = medicationPatchSchema.parse({ name: "Renamed" });
    assert.deepEqual(namePatch, { name: "Renamed" });
    assert.equal(Object.assign({ ...medication, icon }, namePatch).icon, icon);
  }
});

test("medication icons accept allowlisted names and a single complex emoji", () => {
  const medication = {
    name: "Example",
    strengthMg: 1,
    form: "tablet",
    color: "mint",
  };
  for (const icon of [
    ...MEDICATION_ICON_NAMES,
    ...SVG_ICON_CATALOG.map(({ value }) => value),
    "👩🏽‍⚕️",
    "🇦🇹",
    "❤️",
  ]) {
    assert.equal(medicationSchema.parse({ ...medication, icon }).icon, icon);
    assert.equal(medicationPatchSchema.parse({ icon }).icon, icon);
  }
  for (const icon of [
    "hello",
    "🌙🌙",
    "<svg/>",
    " ",
    "🌙".repeat(33),
    "svg:unknown",
    "svg:../pill-spark",
    "svg:color:unknown",
    "svg:color:../valium",
    "Bromazepam",
    "/icons/medications/pill-spark.svg",
    "https://example.com/pill.svg",
    "data:image/svg+xml,<svg/>",
    null,
  ]) {
    assert.equal(
      medicationSchema.safeParse({ ...medication, icon }).success,
      false,
    );
    assert.equal(medicationPatchSchema.safeParse({ icon }).success, false);
  }
});

test("goal periods use real calendar days in chronological order", () => {
  const goal = {
    medicationId,
    dailyLimitMg: 1,
    startsOn: "2026-10-26",
    endsOn: null,
    note: "",
  };
  assert.equal(goalSchema.safeParse(goal).success, true);
  assert.equal(
    goalSchema.safeParse({ ...goal, startsOn: "2026-02-30" }).success,
    false,
  );
  assert.equal(
    goalSchema.safeParse({ ...goal, endsOn: "2026-10-25" }).success,
    false,
  );
  assert.equal(
    goalSchema.safeParse({ ...goal, endsOn: "2026-10-26" }).success,
    true,
  );
});

test("a user-entered zero goal is accepted while negative, nonfinite and oversized goals are rejected", () => {
  const goal = {
    medicationId,
    dailyLimitMg: 0,
    startsOn: "2026-10-26",
    endsOn: null,
    note: "",
  };
  assert.equal(goalSchema.parse(goal).dailyLimitMg, 0);
  for (const dailyLimitMg of [-0.01, Infinity, -Infinity, NaN, 100_001]) {
    assert.equal(
      goalSchema.safeParse({ ...goal, dailyLimitMg }).success,
      false,
    );
  }
  assert.equal(
    goalSchema.safeParse({ ...goal, dailyLimitMg: 0.125 }).success,
    true,
  );
});

test("timezone validation rejects values that cannot group persisted timestamps", () => {
  assert.equal(
    settingsSchema.safeParse({ timezone: "Europe/Vienna" }).success,
    true,
  );
  assert.equal(
    settingsSchema.safeParse({ timezone: "America/New_York" }).success,
    true,
  );
  assert.equal(
    settingsSchema.safeParse({ timezone: "Arbitrary/Zone" }).success,
    false,
  );
});

test("medication reminder cutoffs can be set, changed, cleared or omitted by older clients", () => {
  const medication = {
    name: "Sample",
    strengthMg: 5,
    form: "tablet",
    color: "blue",
  };
  for (const reminderTime of ["00:00", "05:59", "23:59", null]) {
    assert.equal(
      medicationSchema.parse({ ...medication, reminderTime }).reminderTime,
      reminderTime,
    );
    assert.deepEqual(medicationPatchSchema.parse({ reminderTime }), {
      reminderTime,
    });
  }
  assert.equal(
    Object.hasOwn(
      medicationPatchSchema.parse({ archived: true }),
      "reminderTime",
    ),
    false,
  );
  for (const invalid of ["", "6:00", "24:00", "08:60", "15:00:00"]) {
    assert.equal(
      medicationPatchSchema.safeParse({ reminderTime: invalid }).success,
      false,
    );
  }
});

test("a goal has exactly one supported target and unit, with whole intake counts", () => {
  const dates = { startsOn: "2026-11-03" };
  const medId = "e4856f00-0000-4000-8000-000000000001";
  for (const category of ["benzodiazepine", "opioid", "stimulant"]) {
    for (const amount of [{ dailyLimitMg: 0.125 }, { dailyLimitIntakes: 0 }]) {
      assert.deepEqual(goalSchema.parse({ ...dates, category, ...amount }), {
        ...dates,
        category,
        ...amount,
        note: "",
        endsOn: null,
      });
    }
  }
  assert.ok(
    goalSchema.safeParse({
      ...dates,
      medicationId: medId,
      dailyLimitIntakes: 2,
    }).success,
  );
  for (const bad of [
    { category: "unknown", dailyLimitMg: 2 },
    { dailyLimitIntakes: 2 },
    { category: "opioid" },
    { category: "opioid", medicationId: medId, dailyLimitMg: 1 },
    { category: "opioid", dailyLimitIntakes: 1, dailyLimitMg: 1 },
    { category: "opioid", dailyLimitIntakes: 1.5 },
    { category: "opioid", dailyLimitIntakes: -1 },
  ])
    assert.equal(goalSchema.safeParse({ ...dates, ...bad }).success, false);
});
