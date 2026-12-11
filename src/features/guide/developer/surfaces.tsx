import { GuideMenuSurfaces } from "../guide-menu-surfaces";
import { APP_LIGHT_CANVAS } from "@/lib/app-theme";
import styles from "../developer-guide.module.css";

import { Section, Detail } from "./guide-primitives";

export function SurfaceReference() {
  return (
    <Section
      id="layers"
      number="09"
      title="Layers, Glass & Light"
      context="Build The Composite"
      icon="sparkle"
    >
      <div className={styles.detailGroup}>
        <Detail
          title="The Log Intake Button"
          context="Primary / Secondary / Accent"
          open
        >
          <p>
            Today’s Log Intake button pairs a pulsing heart with “Log Intake ·
            Pill me in” on one line. Its blue and indigo gradient matches the
            Within Goal badge. Small glints appear in the padding above and
            below the label.
          </p>
          <p>
            The <a href="#buttons">Buttons &amp; Action Hierarchy reference</a>
            shows both themes, every responsive size, the actual layer values,
            component contracts and inspectable color stops. Keep that shared
            reference beside the implementations when changing a paint recipe.
          </p>
          <p>
            A surface can clip its own pigment while surrounding light remains
            on a separate paint plane. The constant-width edge is measured in
            visible CSS pixels; moving light changes its color and luminance.
            This keeps rounded geometry and readable content independent of
            decorative motion. Focus, pending and disabled behavior belong to
            the button primitive beneath the presentation.
          </p>
        </Detail>
        <Detail
          title="Indigo Dropdowns"
          context="Light &amp; Dark Surface Variants"
        >
          <p>
            Dropdowns use a distinct Indigo variation of the shared Plum/Lilac
            theme. Light mode uses pale Indigo paper with deep Indigo copy; dark
            mode uses an opaque Indigo backplate with light copy. Dialogs and
            reading panels retain their own semantic surfaces. Navigation,
            Appearance, medication choices, categories, intake routes, guide
            controls, journal references and streak details share this menu
            family.
          </p>
          <GuideMenuSurfaces />
          <p>
            Nine canonical menu roles define surface, primary and muted copy,
            outer and inward edges, hover, selection, focused selection and
            keyboard focus. They live in <code>src/lib/app-theme.ts</code>;
            generated CSS and the{" "}
            <a href="#developer-color-group-menus">inspectable menu colors</a>{" "}
            use those same values. Hover, selected and selected-hover paints
            have separate opaque tonal bases, so text remains clear above the
            background field. Choice rows highlight the selected option. The
            Journal index marks the current Library page with a colored edge and
            checkmark.
          </p>
          <p>
            Menu-local aliases adapt existing components without recoloring
            their triggers or parent dialogs. Portals inherit the resolved
            appearance, including a manual choice that differs from the
            operating system. The pre-paint appearance script, explicit mode
            selectors and System fallback share the same recipes. Keyboard focus
            and selection indicators remain independent of motion, and reduced
            motion stops decorative movement. Medication colors and category
            markers retain their saved identities in either appearance.
          </p>
          <p>
            Page-level guidance, dates and milestone labels use the canvas copy
            pair above the mode-aware page canvas. Text inside cards, dialogs
            and readers keeps its own paired surface roles. This distinction
            preserves readable light-mode labels without flattening the
            hierarchy of the card content. Verify both explicit appearance
            choices and System whenever a surface or background recipe changes.
          </p>
        </Detail>
        <Detail
          title="Navigation &amp; Appearance"
          context="One Family Of Menus"
        >
          <p>
            The Journal index opens as an anchored Base UI Menu from 768px and
            as a modal bottom sheet on smaller screens. Appearance and Close sit
            in the header. The area beneath it scrolls through Today, the
            Library and Help &amp; tools, including on short screens. The phone
            sheet supports swiping and accounts for the bottom safe area.
          </p>
          <p>
            The amber Today link uses the journal’s tracking date and shows
            intake and check-in counts. The four Library links show saved
            journal pages, past days, medications in rotation and active goals.
            Counts use the loaded journal and update while the index is open.
            Descriptive labels stand in while the journal loads.
          </p>
          <p>
            The current Library destination carries a colored edge and a
            checkmark. Keyboard focus has its own outline. The calendar leaf
            tips into place as the index opens. Reduced motion displays the
            index in its settled state.
          </p>
          <p>
            Streaks is not listed in the navigation menu. The existing Explore
            Streak Milestones link in Getting Started Guide still opens
            /streaks, and milestone detail routes remain available. The page
            navigation trigger has no streak star, pulse or moving border trail.
            Streak calculations, the 06:00 boundary and milestone pages are
            unchanged.
          </p>
          <p>
            Help &amp; tools groups Getting started, Backups &amp; export,
            Report a bug and the Developer guide. The bug report opens GitHub in
            a new tab.
          </p>
          <p>
            Navigation keys its host by pathname and responsive layout. A route
            or breakpoint change therefore closes the old host, while one shared
            trigger ref points focus return at the live page control. Following
            a destination skips that return so it cannot steal focus from the
            arriving page. Native links preserve modified clicks; desktop menu
            items retain typeahead, and mobile links use ordinary Tab
            navigation.
          </p>
          <p>
            Appearance opens a full-width bottom sheet on phones and a centered
            dialog on desktop. Light, dark and system choices update the palette
            sample and journal immediately. Native radio inputs support arrow
            keys. Done, Close and Escape return to the Appearance control in the
            journal index.
          </p>
        </Detail>
        <Detail
          title="The Iridescence Background"
          context="Unblurred Violet Motion &amp; Viewport Mesh"
        >
          <p>
            <code>JournalBackground</code> fills the dynamic viewport across
            routes and appearance modes. <code>Iridescence</code> moves two
            violet light planes using compositor transforms, with no blur, WebGL
            context, JavaScript frame clock or resize observer. Its original{" "}
            <code>#7c3aed</code> identity and layered washes remain. Hidden
            tabs, open dialogs and reduced-motion preferences pause the page
            field; the loading handoff uses the existing entry gate. The sleep
            recap has its own flat tint from the shared subsection border
            pigment at two-thirds of that border’s opacity; it no longer mounts
            an Iridescence field or canvas mesh.
          </p>
          <p>
            Dark Mode combines Pink300 at 21% opacity and Purple900 at 69%
            opacity above the violet field. A 39% mesh blends orchid, iris,
            rose, lagoon and violet in unequal elliptical pools, with pastel
            equivalents in Light Mode. The lower-left rose/fuchsia pool repeats
            at the upper right. This unblurred mesh stays fixed above the moving
            light and scales to the entire viewport without repeating or zooming
            with page length. A full-viewport Mauve950 glaze at 24% opacity
            covers the mesh. The original React Bits attribution and MIT +
            Commons Clause notice remain at{" "}
            <code>public/licenses/react-bits.txt</code>.
          </p>
          <p>
            APP_CANVAS_BY_MODE pairs the still field, foundation and reading
            inks for each appearance. Dark Mode retains its Plum/Black
            <code> #29213b</code> base, White primary copy and Lilac secondary
            copy. Light Mode uses <code>{APP_LIGHT_CANVAS.base}</code> paper,
            Plum <code>{APP_LIGHT_CANVAS.foreground}</code> copy and muted Plum{" "}
            <code>{APP_LIGHT_CANVAS.mutedForeground}</code>. The same registry
            supplies pre-hydration, loading, offline and browser chrome. Mode
            changes update CSS variables; cards, dialogs, menus and reading
            panels follow Appearance.
          </p>
        </Detail>
        <Detail title="A Dock That Leaves Room" context="Mobile Actions">
          <p>
            Today starts directly with its check-in and intake timeline beneath
            the shared topbar divider. The repeated upper intake/count row is
            removed; a screen-reader-only Daily Log heading preserves the page
            hierarchy. The action row above Log Intake keeps the recorded
            tablet/capsule quantities, including fractions, rather than doses or
            distinct medication counts. Benzo, Opioid and Stimulant quantities
            follow manual categories independently, so overlapping labels may
            count the same quantity in more than one category. Explicit
            categories override legacy flags; names never infer classification.
            Recorded form takes precedence over current form, and
            invalid/non-positive quantities do not contribute to pill totals.
            Historical summaries retain their “Logged X” heading and two-count
            layout.
          </p>
          <p>
            Directly above Log Intake, one compact strip shows icons and exact
            values only: the total stays at the far left, while Benzo, Opioid
            and Stimulant quantities form a right-aligned group. The total uses
            the shared Tablets frame; categories use Brain, Skull and Zap. All
            four retain full names and quantities in accessible labels and
            titles. There are no visible labels, headings or highlighted total
            cell. Two subtle gradient separators divide the right-side pairs,
            with 8px clearance on either side. Their four-second Tailwind bounce
            travels just 2.5px; the second starts half a cycle apart, and
            reduced motion leaves both static. Whole icon/value pairs wrap
            naturally when needed, with the category group staying aligned right
            and the total retaining its left anchor. Layout does not shorten or
            clip formatted quantities and has no character-count thresholds or
            special grid fallback.
          </p>
          <p>
            The action row uses the regular app font for every value, inherited
            directly without a separate condensed font download. Values use
            19px/700 primary canvas copy on a 24px line. Their canonical 24px
            framed markers sit beside them on the same center line with a 5px
            gap. History and other count contexts keep their existing
            typography. Empty-day and fractional quantities use the same layout;
            category totals remain independently overlapping subsets of recorded
            tablet and capsule quantities, not a sum of intake records or mg.
          </p>
          <p>
            The summary glass uses 5px vertical and 8px horizontal padding, 12px
            corners, a 1px edge at 16% visibility and a restrained semantic
            glass fill over 32px blur with 1.1 saturation. Its single-line
            height is 36px: 24px content plus 10px vertical padding and two 1px
            edges. Reduced transparency uses an opaque semantic fallback. Goal
            check-in sits 12px below the 80px Log Intake button. Its counts and
            icons use full opacity over an 8% mauve background. On mobile, the
            dock measures both buttons and reserves room for them below the last
            timeline entry.
          </p>
          <p>
            IntakeLaunchButton opens the intake dialog from Today. It keeps the
            80px footprint and 21px corners of the timeline cards. A 26px heart
            beats to the left of the label, with a signal that appears during
            each double beat. The arrow sits at the far right. The specular edge
            moves with the face on press. Reduced motion shows a still heart
            outline and rim.
          </p>
          <p>
            IntakePrimaryButton supplies the satin face and outboard frame for
            Save Check-In, Save Intake and Save Edits.
          </p>
          <p>
            MedicationActionButton uses TodayActionButton for Add Medication
            with its existing creation symbol, label, dot, Set Up aside and
            arrow. DialogPrimaryButton composes the same satin component, 80px
            height, 21px corners, inset icon well and directional arrow for Save
            Medication, intake saves, check-ins, goals, preferences and sign-in.
            Explicit pending and custom glyphs retain their native submission
            behavior. Ordinary small controls and SecondaryButton keep their
            semantic variants; the new surface is scoped to the prominent page
            actions and the matching toolbar family.
          </p>
          <p>
            IntakeAction reserves its final geometry before its own entrance.
            After shared page-entry readiness, its callback-ref controller
            observes the static root and waits for 20% visibility, so desktop
            actions below a long log do not arrive unseen; the fixed mobile dock
            is already in view. It then waits two rendered frames for the
            responsive portal to stabilize and raises the summary over 740ms.
            The button follows after 140ms for 1060ms; the footer follows after
            620ms for 760ms. Count details join in short overlapping steps. The
            button translates and fades as a unit, preserving its rim and
            shadow. No fixed dock ancestor is transformed, filtered or clipped
            for this entrance.
          </p>
          <p>
            The exact footer animation end settles that component for its
            lifetime. Early pointer/focus, hidden tabs, reduced motion and a
            desktop/mobile DOM replacement after entry has started also settle
            immediately. Re-rendering for clock, counts, theme, drafts or dialog
            dismissal never re-arms it. Before the first entrance starts, a
            hydration-time portal replacement cancels and reassigns the queued
            frames to the committed node. Static base styles stay readable
            without the controller. If intersection observation is unavailable,
            entry starts immediately. The observer disconnects on launch,
            settlement or detach; cleanup also removes frame requests and
            listeners. Existing ambient paint and border loops keep their own
            clocks.
          </p>
          <p>
            PageActionDock fixes both the mobile intake action and Add
            Medication directly to the document body, with the same fade stack,
            gutters, safe-area spacing and secondary note below. The medication
            note reads “Your medications, your defaults, your way.” Desktop
            places each action in the normal page flow at a maximum width of
            446px. ResizeObserver measures its complete height, including a
            wrapped summary, text sizing and safe-area padding. That height plus
            24px drives both the page’s bottom clearance and the viewport’s
            scroll padding, so the final entry and keyboard focus can clear it.
            Short windows reduce the dock’s outer padding to preserve reading
            room while retaining the control’s size and safe-area inset.
          </p>
          <p>
            Two pointer-inert layers soften the page behind the fixed mobile
            action. A long veil reaches 148% of the dock height: Plum mixed with
            15% Purple900 starts at 74% opacity and tapers through six gentle
            stops to complete transparency. A shorter wash reaches 118%, placing
            Fuchsia900 at 16% near the lower left and Violet900 at 18% near the
            lower right, then masking both away above the summary. This replaces
            the former four-layer stack, which approached full opacity at the
            bottom. Light Mode uses sunken Rose/Lilac paper at 86% with matching
            Rose and Lilac washes. The decorative layers add no layout height or
            input targets; safe-area clearance, page scroll reserve and the
            measured dock stay attached to the same fixed parent. Desktop has no
            mobile fade layers.
          </p>
          <p>
            Today also has a shorter, bright fade from the document top to the
            upper edge of the Wake-Up time value. Lilac and Pink200 supply its
            light, with a faint Rose wash near the top right. The top fade uses
            55% opacity in Dark Mode and 64% in Light Mode. Its absolute paint
            scrolls away with the header. ResizeObserver, viewport changes and
            font readiness keep its endpoint aligned without changing the page
            layout or intercepting input. The Medications page reuses
            PageTopFade with its heading as the measured endpoint. Both top
            fades are hidden at desktop widths.
          </p>
        </Detail>
        <Detail title="Canvas & Color Layers" context="Intake Cards">
          <p>
            Intake, Morning/Evening check-in, medication-library and Past Days
            cards share <code>MedicationCardBackground</code> and the selectors
            in <code>card-frame.module.css</code>. One clipped pane uses a
            static theme reading base instead of backdrop blur. Dark Mode layers
            an 8% Pink200 wash and a 6% selected-color wash over transparent
            glass, using canvas-paired ink. Light Mode places 5% Pink and
            selected-color washes over an 82% reading-paper veil and switches to
            the paired reading ink. Reduced transparency and unsupported
            backdrop filtering use an opaque paired base. Folded rear copy stays
            hidden through stack state.
          </p>
          <p>
            Intake, Morning/Evening, medication-library and Past Days cards
            share the same 5⅓px inward outer band. Its pigment mixes two thirds
            of the existing neutral edge with one third of the inner identity
            color. Their identity band is 2⅔px, with 50% selected-color opacity
            in Dark Mode and 34% in Light Mode, plus a 0.4px tighter corner
            radius. A second copy sits within the thick outer band: 22.5% wider
            than the inner line (3.2667px), at half its alpha. Its center is one
            third outward from the thick band’s inner edge, producing an
            approximately 1.9222px inset from the card’s outside edge. A
            decorative, pointer-transparent shadow layer preserves those
            fractional dimensions; browser outlines round them to whole pixels.
            The original fine outside edge remains 1.5px at half the mixed outer
            pigment’s opacity, independently of the increased inner width. These
            paint layers leave the 80px baseline, 21px outer corners, padding,
            stack placement and hit targets intact. Collection cards receive
            these same paint layers without adopting intake-only interaction or
            animation markers. Medication library cards also share the intake
            icon rail, quantity marker, ingredient typography and dose
            alignment; their values describe saved defaults rather than an
            already-recorded dose. On Today, a separate native link overlays the
            main artwork and opens that medication’s detail route. The rest of
            the card remains an edit button, with no nested interactive
            elements. A folded group first reveals on ordinary activation; its
            visible icon then navigates. History cards keep their existing edit
            behavior.
          </p>
          <p>
            The Medications opening uses a compact 24px title on phones, 21px
            below 360px, and 32px from 640px. Its 44px/48px artwork stage and
            saved-count summary align on the same centered row. Below it, the
            14px/500 library heading states the total medication count. Select
            In rotation or Benched to filter the list. Select it again to show
            both groups in usage order. Tap a card to edit it. Hold for one
            second and release, or use its three-dot button, to edit, bench,
            return or view its history. Explicit medication and ingredient
            references keep their own filtering. The notice that edits update
            all past logs uses an explicit 37%-opacity card surface without
            dimming its icon or text.
          </p>
          <p>
            The medication heading uses a static Lucide bottle in the same
            responsive footprint and primary ink. It is visible at first paint
            without a delayed entrance, recurring shake timer or document-wide
            dialog observer.
          </p>
          <p>
            The Medications heading keeps its palette visible on phones rather
            than hiding the entire strip when the total has two digits. Mobile
            shows up to three bars, reduced to two for wider counts or very
            narrow screens. The title yields a little space; exact totals and
            the full palette description remain accessible. Saved names truncate
            before their full-opacity category rail, preserving a minimum gap
            instead of wrapping the top row.
          </p>
          <p>
            GuideOutline keeps the desktop On This Page rail outside the reading
            column. Smaller screens get a persistent topic control with the
            current section and a searchable hierarchy in the shared responsive
            modal: a drawer on phones and a dialog on wider screens. Topic links
            open closed detail ancestors and retain stable fragments. Scroll
            tracking updates the current item and its parents without rewriting
            the URL. The inline contents remain available before enhancement;
            the desktop rail scrolls independently within the main content.
          </p>
          <p>
            The journal layout keeps the brand and navigation controls in the
            top corners as you scroll and move between pages. Both have a 46px
            target with a solid, equal mix of Purple900 and Fuchsia950. The menu
            uses Violet200 ink, and the brand keeps its lavender and pink
            artwork. Keyboard focus adds an offset outline.
          </p>
          <p>
            On Today, the center of the header shows the weekday and date for
            the journal’s timezone and 06:00 tracking-day boundary. The date and
            notification recall area scroll with the page.
          </p>
          <p>
            The branding button uses the shared four-pocket outline with flat
            lavender and pink fills on the menu button’s layered background. Its
            artwork stays still during page entry, hover, press and pull
            gestures.
          </p>
          <p>
            Press the tile to open Today. Pull down to refresh the page or right
            to open Medications. The threshold is captured when the gesture
            starts and adapts to the available screen space. Releasing past the
            threshold performs the action immediately. Pull back before
            releasing to cancel.
          </p>
          <p>
            The shared divider matches the topbar’s full padded width, including
            both guides’ wider content caps. Its 2px thickness and 20.8%-opacity
            canvas foreground stay consistent across the middle, a 35% relative
            visibility reduction from 32%; a 0.35px blur softens the line over a
            static theme surface. Only the first and last clamp(18px, 5%, 32px)
            fade to transparent, preserving its quiet glass edge. Existing 16px
            vertical clearance increases to 20px from 640px, with safe-area
            padding and guide sidebar offsets unchanged.
          </p>
          <p>
            Appearance is a browser preference, separate from journal data. A
            head bootstrap reads light/dark/system before the first paint,
            resolves the device scheme and exposes data-color-mode on html. One
            external store feeds the provider, toast styling and canvas effects.
            Explicit choices survive reloads, synchronize across tabs and ignore
            OS changes until System is selected. Blocked storage keeps the
            current choice in memory and the menu says This Visit Only. No
            preference is sent to the journal API.
          </p>
          <p>
            The authored CSS still uses familiar prefers-color-scheme blocks.
            The postcss-appearance build plugin adds equivalent
            attribute-controlled rules and guards the device fallback when a
            resolved preference exists. This covers generated theme tokens, CSS
            Modules and Tailwind dark variants without copying palettes across
            files. Preserve non-theme media constraints, selector specificity
            and pre-paint theme rules. The generated theme registry remains the
            single source of palette values.
          </p>
          <p>
            Pulling the brand button down reloads the current page. The journal
            shell shows its regular opening and restoration indicators. Session
            storage and the browser history entry preserve the route and scroll
            position across the reload. Once the journal and draft workspace are
            ready, the app restores the viewport. A safety timeout clears an
            interrupted refresh.
          </p>
          <p>
            Page entrances share a visibility boundary with that loading
            presentation. The provider server-renders{" "}
            <code>{'data-page-entry-ready="false"'}</code>, then releases it
            only for ready journal data and workspace, or a terminal error,
            while the real refresh phase is idle. A layout-commit notification
            and direct phase check prevent a stale React readiness value from
            starting motion during scroll restoration. Header adoption, generic
            cards, the mixed log scheduler, Today’s action and the streak
            spotlight wait before reserving starts or consuming entrance timers
            and history markers. A CSS play-state gate also holds finite
            entrances, including check-in progress, page entry and restored
            popups; loading and other ambient loops keep their own lifecycle.
            Controlled dialogs and drawers defer opening without discarding
            parent intent or raw drafts. This boundary covers cold loads and
            terminal error views without a guessed timeout. Busy journal writes
            do not re-arm completed entrances; existing viewport, hidden-page,
            reduced-motion and stack-head ordering rules remain unchanged.
          </p>
          <p>
            MedicationCard composes the same two-row identity for recorded
            intakes, medication-library entries and read-only change previews.
            Intake headings show time, medication name and a compact
            route/form/category rail; the lower row keeps active ingredient and
            dose arithmetic. Library headings remove the old Default prefix,
            while a small colored form badge accompanies the ingredient below.
            Library cards and Past Days day links now opt into the same shared
            intake glass surface and frame described above. This includes the
            5⅓px inward mixed rim, 2⅔px identity band, faint copied rim and
            separate 1.5px outside edge, with mode-specific washes and reading
            ink. Paint remains independent of the icon pigment or a fixed-color
            SVG, and native full-card activation opens the appropriate editor.
          </p>
          <p>
            The shared details fill a 56px artwork stage inside the 80px card.
            Names retain compact 15px/650 typography; intake times use
            13.5px/700 at roughly 75% foreground. Both rows remain single-line,
            with the name truncating before its bounded, horizontally scrollable
            indicator rail. The route, form and category symbols sit close
            together in primary outline ink, with a dot separating the
            route/form pair from categories; filled form helpers are suppressed.
            An intake route is an explicitly recorded value, never inferred from
            medication form. The ingredient begins at the lower row’s left edge;
            quantity × strength and total dose stay protected at the right.
            Known ingredients retain primary ink and weight, while Unspecified
            stays quieter. Library forms use a compact selected-color shadcn
            Badge with an appropriate outline glyph rather than a plain Tablets
            label. Library headings protect at least 12px between the truncated
            name and indicator rail, with 6px between full-opacity category
            symbols. The bounded rail scrolls horizontally when needed. The
            layout preserves long-value titles and full accessible descriptions.
          </p>
          <p>
            Empty intake previews retain the real card geometry and a Mauve-gray
            palette, with the Final Look title at 82% opacity. While the
            skeleton is shown, the entire preview section uses an additional
            11/18 opacity multiplier, about 39% less visible. A complete preview
            returns to full section opacity. A 6.8-second CSS sequence
            compresses and rebounds the icon frame, releases three rings, eight
            rays and eight particles, then relays light through the rows and
            opposing border trails into two edge flares. These are fixed
            decorative elements, with no particle timers or per-frame DOM
            changes. The existing visibility gate pauses the whole sequence
            offscreen, on hidden tabs and behind nested dialogs; reduced motion
            renders a static preview. The empty artwork disables its unnecessary
            backdrop filter. Choosing a medication replaces and unmounts the
            skeleton.
          </p>
          <p>
            Each saved intake is one native full-card edit button. The
            data-intake-card-action marker preserves stack keyboard disclosure
            and reference-arrival focus. Decorative artwork and glyphs remain
            hidden from assistive technology; accessible descriptions retain the
            actual route, form, quantity and dose. The new optional
            MedicationCard intakeRoute prop is shared with notification
            snapshots, so the recorded route appears in the original card design
            without a separate route badge outside it. Disabled cards keep the
            native disabled state.
          </p>
          <p>
            Main medication artwork now reflects the intake quantity. A recorded
            1.01 renders two frames; 2.5 renders three, for any medication form.
            Library cards and the live journal preview use their default
            quantity, while actual entries use their own recorded value. The
            appearance hero, history’s unique-medication previews and check-in
            illustrations remain single frames.
          </p>
          <p>
            MedicationCardIconStack places the leftmost frame above the others.
            Each next frame is 92% of the preceding size and 83% of its opacity,
            with all vertical centers aligned. Every quantity keeps a 48px
            artwork anchor, 30px glyph and 56px rail at all breakpoints; the
            front starts at a fixed 4px inset and never shrinks. Rear frames
            begin with 20% exposure of their own smaller widths, then compress
            only those exposed edges into the remaining 4px of rail. This bounds
            the fan without scaling its main artwork. Cards keep an 80px
            baseline; only an unusually long quantity adds headroom above the
            artwork, preserving both text rows and their reserved clearances.
          </p>
          <p>
            Decorative artwork stops at three frames, independently of the
            recorded amount. MedicationQuantityBadge now displays the total as ×
            n in primary ink at the artwork’s top-left, without a badge
            background: 2.5 units reads × 2.5, not +1.5. Its 10px caption uses
            the stored number directly; long legacy values wrap instead of
            shrinking to 7px, rounding or being ellipsized. A separate tooltip
            uses that same exact number. Ordinary labels sit at top 1px/left 0
            within the 56px rail, clear of the pill’s glyph. Labels longer than
            nine characters get an in-flow strip above the 48px artwork; the
            settle response follows the glyph’s center rather than the enlarged
            rail. Non-unit positive fractions are also represented; an ordinary
            quantity of one needs no extra label, and invalid/nonpositive values
            omit it. The old top-left form overlay moves into the heading rail.
            MedicationCardIconFrame now hosts both medication glyphs and the
            animated coffee/moon artwork. Intake, check-in, medication-library
            and Past Days artwork use a 6px inward glass rim at 28% combined
            alpha (20% selected color plus 8% primary ink), with static tint
            layers instead of backdrop blur. Its opaque face is clipped to a
            6px-padded content box to expose the glass ring. The 1px saturated
            family-400/500 inner rim stays at 78%, inset 6.75px with a 9.25px
            radius and a 0.75px gap. Morning uses a warm Rose400 identity while
            Evening uses a cool Violet400 identity through the same
            MedicationCardBase, card-frame borders, 96px glass pane and the same
            faint selected-color tint as a matching intake. Both share the
            mode-specific washes, light reading veil and reduced-transparency
            fallback. Their former independent background and drawn icon-frame
            overlays are removed. Coffee and moon scenes keep a stable
            day/period identity; opening, editing, saving and closing check-in
            dialogs never remount their artwork or replay its entrance. Their
            existing animation timelines continue uninterrupted. Book artwork
            stays static. Standalone previews retain their 3.5px outer frame.
            The shared base retains a 48px tile. One inner entrance owner
            animates the whole fan, while the quantity label enters separately
            and grouped disclosure never remounts its frames. Recorded intake
            faces now paint a centred 60px surface around that anchor, retaining
            the 6px outer stroke. Two equal 1.85px saturated strokes frame the
            drawing: the middle stroke sits 60% outward through the thick rim,
            while the inner stroke consumes two thirds of the former clear gap
            toward it. The 30px drawing grows proportionally to about 39.5px
            around its original centre. A 37% icon overlay uses the same family
            pigment. Real card washes use that exact pigment at 18% on the
            right, 10% at 74% across toward the left, then 6% at the left edge;
            the final falloff is about 42% steeper. Empty skeletons keep their
            neutral wash. These intake-only styles also cover historical
            entries, notification snapshots and Final Look.
          </p>
          <p>
            The recorded-intake heading rail starts with an atomic route and
            physical-form pair, using the normal 2px inter-icon gap. A dot with
            balanced side spacing separates this pair from the medication
            categories. Entries without categories omit the dot. Every glyph
            uses a 13px viewport, primary ink, no fill and a 2.5px stroke,
            including custom route SVGs. The bounded rail remains horizontally
            scrollable, preserving the name’s space.
          </p>
          <p>
            Card artwork uses a brief spin, full-size rebound and restrained
            end-state response. <code>CardIconSettle</code> supplies a soft
            halo, two rounded-square ripples and four small flecks in the
            artwork’s color. The response fits inside the existing card entrance
            budget: main icons use 1320ms and rear icons 1095ms, while their
            parent cards retain 1440ms and 1200ms. Folded previews suppress
            these decorative entries. Saved glyph rotation and the quantity
            fan’s layout stay independent of the motion.
          </p>
          <p>
            The mounted MedicationCard path renders route and form in the
            heading rail. Its artwork overlay is the plain total-quantity
            annotation described above, outside the spinning wrapper and without
            a counter surface or corner form tile. Today, historical intakes and
            read-only notification intake previews share this presentation.
            Library defaults can determine the decorative fan but do not gain
            the annotation; appearance heroes, history summaries and check-in
            artwork stay single frames. Reduced motion shows the settled
            artwork.
          </p>
          <p>
            Appearance groups the symbol search and compact rounded color
            samples, preserving their quiet selection treatment. Final Look is
            an independent sibling section rather than another panel inside
            Appearance. Its visible showcase has 44px of clearance above and
            44px before Save Medication; the save gap is reduced by one third
            from its earlier 66px. Both sections share one stateful component,
            so search, color, preview motion and Undo remain connected. Final
            Look reuses the actual shared medication-card surface, reflecting
            the saved icon, chosen pigment, shape and intake content. Its
            section surface uses semantic reading roles rather than a separate
            warm overlay that could obscure the artwork.
          </p>
          <p>
            Final Look uses a restrained selected-color gradient behind the
            semantic reading surface, with its mode-aware neutral overlay. Both
            decorative layers stay at scene level zero; one foreground wrapper
            stays above them. Its icon-only MedicationCardBase and real
            MedicationCard sample retain saved pigment, rotation, ingredient,
            categories and per-unit strength. These preview cards reuse the
            shared semantic base, restrained Lilac reflection and quiet glaze,
            but disable backdrop filtering and keep a solid native inward edge.
            The explicit mask-free fallback prevents a full-surface mask from
            covering their real icon or journal sample. Normal journal cards
            retain the 96px glass filter and inward gradient rim. A faint
            geometric network sits behind the foreground using a quiet,
            mode-aware Lilac tone. The centered rounded title group separates
            Final Look and Live Preview. It starts at half size and grows
            uniformly as the preview enters the dialog viewport, reaching full
            size when its bottom comes into view. Fading side rails extend
            during the final fifth of that scroll. Cached layout and one queued
            frame per scroll batch avoid repeated card measurements or an idle
            render loop; reduced motion shows the full static heading. The
            preview eye runs a 1.28-second squeeze and spring reveal, with a
            pupil rebound, soft halo, two expanding ripples, eight staggered
            rays and four paired star/dot accents. One scene owns completion so
            every echo finishes before cleanup. Blinks start every 13 seconds;
            hidden/offscreen views and reduced motion stop both the animation
            and its idle timeout. The effect uses small SVG/CSS layers and never
            rerenders the surrounding form. In both intake dialogs, the
            full-size Final Look badge sits above the daily summary and preview
            card. Below the card, paired chevrons show how this dose contributes
            to the count and total for the selected medication and tracking day.
            On edits, the starting values exclude the original entry. The ending
            values include the revised dose once. Color chips use the selected
            pigment at 40% and a matching family-900 ink, including a neutral
            fallback. The preview shows quantity and per-unit strength as 2
            tablets / 20 mg beside the calculated 40 mg total. Compact Surprise
            Me and Undo now affect only color and symbol. Manual rotation
            controls are removed; saved angles remain unchanged for
            compatibility. An optional previewMotion draft field defaults to
            true and controls independent frame and symbol loops. It survives
            reopening and refresh; CSS reduced motion always settles both loops.
            These transforms never hide content or alter saved medication data.
          </p>
          <p>
            MedicationIndicatorMark and MedicationCategoryGlyph share one tile
            system for all 19 manually selected categories. Shared medication
            cards use the category glyphs as primary-ink outlines in their
            heading rail; selectors and linked references retain colored
            category tiles. The rail displays every selected label, including on
            the oldest linked intake. A bounded horizontal rail preserves the
            single-line heading when many labels are selected; categories are
            not replaced by a count or silently omitted. Journal medication and
            ingredient references reuse the same glyphs and palettes. Current
            manual metadata is authoritative; names never infer classification.
            The three quantity-summary categories remain independent of this
            complete display catalog. The medication editor’s selected summary
            uses a scoped <code>{'presentation="form"'}</code> instead: real
            shadcn Badge pills show plain primary-color glyphs without their
            colored tiles. A 4/3 layout scale enlarges the pills and text; each
            side has 12px padding above a more visible neutral fill. Glyphs
            shrink by 32% before sharing that scale, keeping them compact.
            Priority labels remain first, followed by up to three general labels
            and an accessible overflow count. The Categories dropdown and shared
            card, goal and streak markers retain their existing presentation.
          </p>
          <p>
            Benzo retains the Categories selector’s #fda4af tile with a pink-700
            Brain. Opioid uses rose-400 with rose-700 Skull; Antidepressant uses
            orange-300 with yellow-600 HeartHandshake; Antipsychotic keeps Brain
            in purple-700 on violet-300; Sleep Aid keeps MoonStars in indigo-700
            on indigo-300. Stimulant now uses Zap in cyan-700 on cyan-300. Mood
            Stabilizer keeps YinYang in lime-700 on lime-300; Pain Relief keeps
            Heartbeat in pink-600 on pink-300. Hormone uses Venus in emerald-600
            on green-300, and Digestion keeps BowlFood in teal-700 on
            emerald-300. The remaining labels retain their established palettes.
            Pills is a separate indigo-300/violet-900 Tablets display marker,
            not a medication category.
          </p>
          <p>
            Frames are opaque and identical in both themes, with an 80% glyph
            proportion and corners at 7/22 of the outer size. Lucide glyphs
            share a 2.5 stroke; retained Phosphor artwork uses its native bold
            paths. A 22px frame therefore has 7px corners and a 17.6px glyph.
            Cards use 20px tiles on phones and 22px from 768px; other contexts
            change the outer size without adding a second fill or outline. Main
            medication artwork retains its saved pigment and rotation without
            category dots.
          </p>
          <p>
            Shared medication cards retain their 80px height and two single-line
            rows. The first-row name yields to the bounded indicator rail.
            Library and appearance-preview cards use a compact selected-color
            Badge with an outline form glyph before the active ingredient below.
            Its width is capped at 48% of that flexible label region, and both
            labels can ellipsize. Actual intake rows keep form and recorded
            route in the top rail, so the lower row starts with the ingredient
            and protects the dose arithmetic at the right. Full names and labels
            remain available through accessible descriptions and titles.
          </p>
          <p>
            Intake and check-in times use a 700-weight rounded system stack:
            ui-rounded, SF Pro Rounded, Segoe UI and system-ui, retaining
            tabular numerals without loading another font. Intake second rows
            center the form/substance pair and dose together. Their protected
            gap adds 2px to the responsive Basic minimum; flexible copy
            truncates before entering that space. Calculation and total sit 4px
            apart on phones and 5px from 768px. Intake total numbers and their
            unit use a 17/12 multiplier, an increase of exactly 5/12 or 41⅔%.
            The normal number is 15.0520833px; long values use 13.546875px. Both
            use a 20px line box, with a 12.75px mg label alongside on the same
            baseline. Library and preview totals keep their existing 15px/13.5px
            numbers and 11px unit. No quantity or recorded dose changes.
            Unspecified remains a reduced-visibility label for an unrecorded
            ingredient, without implying the medicine has none.
          </p>
          <p>
            Log Intake medication choices use compact rows with saved artwork,
            the medication name and exact strength. The optional Intake route
            selector records a manual per-entry value, separate from medication
            form. New entries suggest the medication’s most frequently recorded
            route; ties use latest taken time, and no recorded route falls back
            to Swallowed. Saved entries and restored draft selections stay as
            entered. Existing stored routes use the same Swallowed label
            throughout the journal. Its shared catalog still drives the dropdown
            and API allowlist.
          </p>
          <p>
            Amount Taken is one 40px rounded-rectangle field. Its 1px border and
            equal 5px inner padding enclose 28px minus/plus buttons with 8px
            corners and centered 14px icons. The editable quantity, its
            tablet/drop/pump unit and the calculated mg dose share the central
            row: a 6 mg tablet can read 0.5 tablets · 3 mg. The mg amount is
            calculated from quantity and current strength; the quantity remains
            the value saved to the intake.
          </p>
          <p>
            Every medication accepts comma or dot input with at most two
            fractional digits, including medications whose buttons step by whole
            units. Extra typed digits are truncated. Valid higher-precision
            prefills and restored drafts are rounded half up for display. A step
            starts from that visible fraction and uses the medication form’s
            increment, within 0.01–10000. A new amount that rounds to zero
            requires correction rather than an automatic increase. An untouched
            existing quantity keeps its exact saved value through
            date/route-only edits, with an approximation marker when its display
            is shortened. Typing, presets or stepping explicitly adopt
            two-decimal precision; focus and blur alone preserve the original
            quantity. The inline mg value uses at most two decimals, with
            &lt;0.01 mg for a smaller positive dose and an em dash for an
            invalid amount. This presentation does not reduce stored history
            precision or change dose formatting elsewhere in the journal.
          </p>
          <p>
            Time Lock sits at the center of the When Taken border. Date Taken
            and Time Taken share the row below in 40px-high fields. Log Intake
            and Edit Intake share the same draft feedback and pin controls.
            Reset Draft clears the form and releases pinned timing. Edit Intake
            also offers Delete Intake. Both actions have a review and an
            explicit confirmation. Manual date/time changes use the shared,
            journal-scoped intake:timing draft. Saving an intake preserves the
            pin. Editing either field pins the timestamp. A 64px drag in any
            direction pins immediately. A stationary hold pins on release after
            2⅓ seconds. Repeating either gesture refreshes the pin. A tap
            returns to now after the animation. Closing mid-reset still honors
            that reset. Fresh current-day forms and explicitly reset forms use
            the existing minute clock without draft writes. Untouched edits
            retain their recorded instant. Reduced motion shows each state as a
            still icon. Native number spinners and date/time icons are hidden.
            Intake context inputs and card notes are removed; saved historical
            notes remain in storage and backups. Medication choices and the
            closed value use the shared Brain, Skull and Zap indicators. The
            menus share 38px minimum rows with 11px text and softened 23px
            colored icon tiles: 28% tile backgrounds in light mode and 22% in
            dark mode. Benzo, Opioid and Stimulant markers retain their
            canonical opaque pink, orange and cyan tiles in both themes,
            matching cards and summaries without a second tinted wrapper.
            Selected rows keep the “· selected” caption, stronger warm fill and
            checkmark. Only Type and Categories keep the label and caption
            together on the left with a 12px gap. Labels stay on one line and
            truncate instead of wrapping. A minimum 32px rail clearance
            separates the text from a 14px CircleCheckBig at a 14px trailing
            inset. The shared SelectItem accepts an optional indicator for these
            two pickers; Route and other selects retain their existing
            presentation. Selected and keyboard-focused options have no
            enclosing border, outline or shadow. Keyboard focus instead
            underlines the label and strengthens its warm fill. Other sits below
            a short inset separator and an 8px gap, with quieter text until
            selected. Categories lists all 19 options without a search field in
            a 256px popup, constrained to the viewport. Its fixed header and
            footer sit outside the listbox; only the options scroll. An inset
            separator precedes the footer with 8px spacing on each vertical
            side. Clear and Done share subtle 28px foreground-tinted controls
            with compact labels and tiny leading Trash/CheckCheck icons. Clear
            always appends a dot and the selected count, including 0, and is
            disabled when empty. The centered “19 options” count stays between
            the buttons. Multiple selection keeps the menu open, normalizes the
            stored order and preserves native typeahead, Escape and focus
            return. Old drafts with a category search string still restore their
            selections; that obsolete string is ignored. Medication choices keep
            their saved artwork, exact strengths and contextual “This intake”
            caption. Quantity and draft behavior stay connected to the existing
            controls.
          </p>
          <p>
            Shared dialogs are explicitly modal. The document root declares
            overflow-y: auto so Base UI locks the actual viewport instead of
            relying on body overflow propagation in Safari. Base UI retains
            ownership of nested locks, gutter compensation and cleanup; no
            fixed-body or second scroll-lock manager is added. Expanded
            notifications share that reference-counted lock; their gesture
            boundary blocks pans over headers, scroll edges and the page.
            Outside presses stay on the shield until release, then collapse the
            notification without clicking through. Dialog and drawer scrollers
            contain overscroll, while backdrop touch gestures cannot pan the
            page. Every dialog and modal drawer uses a static color veil instead
            of live backdrop blur. A separate 36% color mix uses #4b1f0cd9 in
            dark mode and #fad3a7 in light mode. The dark source color keeps its
            original alpha before the 36% mix; this yields about 30.6% effective
            alpha, while the light overlay is 36%. Manual Appearance choices and
            system mode resolve through the same prepaint flag; nested dialogs
            keep their existing lock and dismissal behavior.
          </p>
          <p>
            Shared close controls use a 36px rounded-square face with 8px
            corners, an 18px glyph and a 44px target. A subtle foreground fill
            keeps the control visible without a decorative outline. Shared
            dialog and drawer headers use 22px titles on mobile and 24px from
            768px, without leading title artwork. Context follows beneath the
            title in 12px copy without a dot or slash, and visible descriptions
            align to the title’s text column. Reader and writing-help headers
            also begin with text; body artwork and action icons stay in place.
            Morning and Evening share the intake draft footer. Its inline Reset
            Draft control locates the reset icon and opens a short guide. The
            confirmation identifies which local changes it will discard. A sweep
            marks the reset while the editor is locked.
          </p>
          <p>
            Dialog heading sections use 7/12 of their previous top padding, a
            5/12 reduction, while keeping their text and action sizes. Headers
            are part of the content flow: title, supporting copy and header
            controls scroll out of view together. Mobile drawers place the
            header inside the same remembered scroller as the form, matching
            desktop dialogs. Edit Intake omits the duplicate Update Entry
            context and keeps its existing description directly beneath the
            title. Heading artwork is omitted; medication selectors and
            functional action icons retain their purpose. Reader, writing-help
            and confirmation dialogs use the same compact top-spacing rule and
            whole-content scrolling. Shared modal scroll hosts disable browser
            scroll anchoring, so header reflow at the drawer/dialog breakpoint
            cannot overwrite a remembered numeric position before the new layout
            restores it.
          </p>
          <p>
            Medication dialogs use their own slightly higher, compact header
            with a longer visible description. Reset Draft and the edit-only
            Bench or Return to rotation action sit beside Close. The paired
            actions have a 2px gap, followed by 8px before Close. All three
            controls use 17/24 of the top bar’s 46px control and 23px glyph
            sizes: approximately 32.5833px and 16.2917px. Their existing colors
            and borderless treatment stay intact; other dialog headers keep
            their shared geometry. Reset and status changes open separate
            confirmations, initially focusing Keep Editing. Pending work blocks
            repeated submission and dismissal, while an inline error keeps a
            failed action available to retry. Focus returns to its trigger, or
            to Close when resetting disables that trigger. Closing the editor
            returns to its original list card or Add Medication; benching an
            opener that leaves the visible list falls back to the stable Add
            action.
          </p>
          <p>
            Dialog saves delegate through DialogPrimaryButton to
            TodayActionButton on the shared Button host. Today, page-level Add
            Medication and submissions all share the full 80px height, 21px
            corners and mode-paired satin face, inward edge and inset icon
            treatment, without restyling ordinary small controls. Pending
            replaces the leading glyph and keeps native submission/disabled
            behavior. Dialog action clearance and the separate keyboard focus
            ring remain available; the submission adapter enforces the main
            action’s geometry even when older callers still supply compact
            utility classes.
          </p>
          <p>
            Intake and history week groups share the same 8px spacing token and
            complete mounted card faces. Their Reveal/Collapse control keeps a
            44px native touch area and a compact measured label notch. The
            sentence reads naturally—Reveal 3 intakes, Collapse 3 intakes, or
            the corresponding days wording—with only the number emphasized. Both
            side chevrons use a heavier stroke. Intake controls join the frame
            with one shared translucent stroke, without changing layout or the
            hit target. Keyboard focus stays visible, and changing open state
            preserves the count and intrinsic label measurements.
          </p>
          <p>
            The intake group outline and its Reveal/Collapse control fade in
            together over 400ms. Both have a transparent background. Fractional
            frame and label edges keep the two joins closed. Height-only
            disclosure updates need no geometry reads. Past Days week groups
            retain their existing theme washes. Collapse and Reveal retain their
            direct transitions and keyboard behavior.
          </p>
          <p>
            Stack presentation is saved per journal and day in the existing
            local workspace, separately from form drafts. Persist user intent
            rather than animation progress: Collapse saves its closed target
            immediately, and a new Reveal replaces that intent. Hydrate before
            layout and reconcile saved IDs with live records. Older additional
            head IDs are ignored; only expansion of the original first entry is
            retained. The bounded store keeps up to 60 recently used day views.
          </p>
          <p>
            Shared subsection backplates use the semantic surface family. Dark
            cards and popovers use opaque Plum backplates; related reading
            panels retain 94% Plum glass. Light cards and popovers use opaque
            rose/lilac paper with deep Plum copy. Foregrounds remain opaque and
            independently paired. Registry tests composite translucent panels
            over the moving ramps and neutral extremes, then check normal text
            at 4.5:1 or better. Component decoration may add depth, but it must
            not replace that readable base.
          </p>
          <p>
            Past-day links now reuse the intake card’s full 80px frame, 21px
            corners, 5⅓px inward mixed rim, 2⅔px identity edge and separate
            1.5px fine outside stroke. MedicationCardBackground supplies the
            same mode-aware glass, Pink/selected-color washes and light
            reading-paper veil as the timeline and library. Artwork follows the
            first chronologically taken medication, including its saved icon and
            rotation; reflection-only days retain Morning or Evening artwork.
            Month/day and weekday share the top row with pill/Benzo totals;
            Logs, unique Meds and saved check-in periods occupy the lower row.
            No reflection prose, dose-goal judgment or quantity fan appears.
            Full dates, counts and medication names remain accessible, and the
            entire face stays a native day link.
          </p>
          <p>
            Past Days groups these same cards into Monday–Sunday ISO weeks,
            newest week and newest day first. Each compact heading pairs the
            week number and ISO week-year with its full Monday–Sunday date
            range, including weeks spanning two calendar years. Only recorded
            tracking days appear; gaps do not create empty cards.
            Reflection-only days remain part of their week. The journal’s
            timezone and 06:00 reset resolve the day before calendar grouping
            begins, so grouping does not move an entry to another day.
          </p>
          <p>
            Multi-day weeks reuse the intake stack’s measured card positions,
            inward glass frame, quiet static pink/purple tint, notched footer
            and dual chevrons. Activating a folded stack reveals its days; after
            opening, each original card remains a native day link.
            Reveal/Collapse preserve mounted faces and keyboard focus, and
            reduced motion settles immediately. A one-day week needs no
            disclosure. Expansion and the recorded-day loading budget resume
            from the journal-scoped history view, independently of form drafts.
          </p>
          <p>
            Load more weeks advances the existing 20-recorded-day budget, then
            includes the complete boundary week. It never splits a week across
            batches. The opening coverage counts all recorded past days and
            intakes, including those not yet loaded; today and future tracking
            days stay outside Past Days. These stacks change only presentation
            and leave saved intake and check-in data unchanged.
          </p>
          <p>
            Each individual past-day page opens with a centered weekday and
            month/day/year, small recorded-intake and unique-medication counts,
            a compact Past Days link and a short separator. The overview
            statistics, Medication Totals cards and separate Logged intake
            summary row are removed. The focusable <code>#logged-intakes</code>{" "}
            region directly contains the intake cards or their empty state,
            without adding a visible heading. Check-ins, timeline order,
            Previous/Next day navigation and Add missed intake keep their
            existing behavior. Reflection-only days show zero intakes rather
            than inventing medication activity.
          </p>
        </Detail>
      </div>
    </Section>
  );
}
