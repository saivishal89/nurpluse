# NutriPulse AI — Complete UI/UX Design System & Mobile (Stitch) Spec

## 1. Visual Identity & Theme Tokens (`src/index.css`, `index.html`)
NutriPulse AI uses a **Soft Neumorphic Light UI** paired with **Royal Blue → Cyan** linear gradients, crisp tabular numbers, and frosted glass surfaces.

### Color Palette
| Role | Value / Hex | CSS Token / Usage |
| :--- | :--- | :--- |
| **Canvas Backdrop** | `#e8eef6` | Main background + `.bg-mesh` soft radial highlights (white top-left, cyan top-right, blue bottom-center) |
| **Header & Mobile Nav Bar** | `#ebf0f7` / `#eff4fa` (translucent + `backdrop-blur-xl`) | Sticky top header (`h-16`) & fixed bottom mobile nav bar |
| **Elevated Card Surface** | `#f8fbff` → `#edf2f8` (`145deg`) | `.glass-card` (`rounded-[28px]`, `1px solid rgba(255,255,255,0.9)`, dual light/cool-slate shadows) |
| **Inset / Recessed Surface** | `#e6ecf4` | `.inset-surface` (segmented switches, progress tracks, food log rows, empty states) |
| **Neumorphic Input** | `#eef3f9` | `.neu-input` (soft inner bevel, focus border `#3b82f6`) |
| **Primary CTA Gradient** | `#2563eb` → `#3b82f6` → `#06b6d4` (`135deg`) | `.neu-btn-primary` (pill buttons, active tab pill, camera FAB, calorie ring gradient) |
| **Soft Tactile Button** | `#f8fbff` → `#e7edf6` | `.neu-btn-soft` (Google button, secondary pills, streak & water chips) |
| **Primary Heading Ink** | `#0f172a` (`slate-900`) | Titles, KPI numbers |
| **Body & Label Ink** | `#1e293b` / `#334155` / `#64748b` | Body copy, muted metadata |
| **Macro & Status Colors** | Protein: `blue-600 → cyan-400` · Carbs: `indigo-500 → blue-400` · Fat: `cyan-500 → teal-400` · Fiber: `emerald-500 → teal-400` | Progress bars inside Daily Energy Balance |
| **BMI Gauge Segments** | Cyan (`#22d3ee`, <18.5) · Emerald (`#34d399`, 18.5–24.9) · Amber (`#fbbf24`, 25–29.9) · Rose (`#fb7185`, ≥30) | WHO BMI scale bar + slider marker |
| **Error / Alert Banner** | `bg-rose-50`, `border-rose-200`, `text-rose-700` | Auth errors & allergy alerts |
| **Success / Notice Banner** | `bg-emerald-50`, `border-emerald-200`, `text-emerald-700` | Confirmation notices & healthy weight range |

### Typography
- **Display / Headings**: `Sora`, `Plus Jakarta Sans` (`--font-display`)
- **Body / UI Copy**: `Plus Jakarta Sans` (`--font-sans`)
- **Numbers, Macros, Calories & Timers**: `JetBrains Mono` (`.font-mono-num`, `tabular-nums`)
- **Icons**: `lucide-react` + `Material Symbols Outlined`

---

## 2. Navigation Architecture (Desktop vs Mobile)
- **Desktop Top Header (`src/components/Header.tsx`)**:
  - Sticky `64px` top bar: Brand icon + title + daily calorie/diet summary on left; right action pills: Streak (`Xd`), Hydration (`%`), Install App button, Google Account/Sign In button, Notifications bell with badge count, Profile pill.
  - Second row segmented inset strip with 8 tabs: **Today** (`dashboard`), **AI Coach** (`coach`), **Scan AI** (`scanner`), **Meals & Prep** (`mealprep`), **Workouts** (`workout`), **Hydration** (`water`), **Milestones** (`streaks`), **Insights** (`reports`).
- **Mobile Bottom Navigation (`src/App.tsx`, `< md`)**:
  - Fixed bottom frosted bar (`bg-[#eff4fa]/95 backdrop-blur-xl`, safe bottom padding `pb-24` on main container):
  1. **Today** (`LayoutDashboard`)
  2. **AI Coach** (`Bot`)
  3. **Center Floating Camera FAB (`-mt-6 w-14 h-14 rounded-2xl neu-btn-primary`)**: **Scan AI** (`Camera`)
  4. **Meals** (`CalendarDays`)
  5. **Workouts** (`Dumbbell`)
  - Secondary views (**Hydration**, **Milestones**, **Insights**) are reachable from header pills (Streak & Hydration) or mobile quick-access shortcuts.

---

## 3. Core Screens & Components
1. **Login / Sign Up (`LoginPage.tsx`)**:
   - Centered Soft Neumorphic card (`rounded-[28px]`, `max-w-md`) with top-right inset pill toggle (`Login` | `Sign Up`).
   - Underline-style inputs (`Full Name` on Sign Up, `username@mail.com`, `Password` with show/hide eye button, `Forget Password?`).
   - Full-width pill CTA gradient button (`Sign In` / `Sign Up` / `Send Reset Link`), divider (`OR`), soft pill `Continue with Google`, and `Continue in Local Guest Mode →`.
2. **Today Dashboard (`Dashboard.tsx`)**:
   - **Daily Energy Balance Card**: Circular gradient calorie progress ring (`kcal left` center readout) + `Eat / Burn Goal / BMI` summary line + `%` gradient pill + 4 macro progress bars (`Protein`, `Carbs`, `Fat`, `Fiber`).
   - **Quick Actions Card**: 2-column soft tile buttons (`Scan Meal AI`, `Ask AI Coach`) + full-width gradient CTA pill (`+ Log Verified Food / Custom Meal`).
   - **Hydration Quick Card**: Progress bar + consumed/target `ml` + `+ Add 250 ml Glass` soft pill button.
   - **Interactive BMI & Calorie Burn / Eat Planner (`BmiCaloriePlanner.tsx`)**: Current BMI + WHO segmented gauge bar (`15`–`35+`), inline `Height (cm)`, `Weight (kg)`, `Goal (kg)` inputs, goal/diet presets, daily eat & burn calorie sliders, projected weekly weight change, `Auto` reset, and `Fix My Diet & Save` CTA.
   - **Weight Progression (`WeightTracker.tsx`) & WHO BMI Trajectory (`BmiTrajectoryChart.tsx`)**: Recharts `AreaChart` & `LineChart` with `ResponsiveContainer`, dashed slate gridlines (`rgba(148,163,184,0.22)`), and light `#f8fbff` rounded tooltips.
   - **Today's Food Journal**: Vertical list of `.inset-surface` meal rows with meal-type badge, macros (`kcal`, `P`, `C`, `F`, `Fiber`), and delete icon button.
3. **AI Nutrition Coach (`AiNutritionCoach.tsx`)**: Multi-turn chat interface with slide-out session history drawer, `Fresh Start` reset, prompt suggestions, and error retry state.
4. **AI Photo Scanner (`AiPhotoScanner.tsx`)**: Camera/gallery image upload, optional meal notes, meal-type selector, AI macro breakdown card (`healthScore`, itemized food list, nutrition insight), and one-tap log to Today's Food Journal.
5. **Meals & Prep (`MealPrepPlanner.tsx`)**: Day selector pills (`Mon`–`Sun`), meal cards with one-tap `Log` action, AI 7-day plan regeneration, interactive batch-prep countdown timer, and categorized grocery checklist.
6. **Workouts (`WorkoutPlanner.tsx`)**: 7-day split selector, set completion toggles, rest timer with Web Audio chime (`sound.ts`), and AI split generator.
7. **Hydration (`WaterTracker.tsx`)**, **Milestones (`StreaksAndMilestones.tsx`)**, **Insights (`WeeklyReports.tsx`)**: Dedicated cards for 250 ml glass tracking + reminders, XP level & streak badges, and 7-day adherence bar chart with print/PDF support.
8. **Modals**: `ProfileModal.tsx` (live Mifflin-St Jeor BMR/TDEE preview + dietary/allergen settings), `ManualFoodModal.tsx` (verified USDA/ICMR food search + gram slider + custom macro tab), `NotificationModal.tsx`, `InstallAppModal.tsx`.

---

## 4. Recharts 3 Conventions (Light Neumorphic)
- Wrap charts in `<ResponsiveContainer width="100%" height="100%">` inside fixed-height (`h-52` / `208px`) containers.
- Gridlines: `stroke="rgba(148,163,184,0.22)"`, `strokeDasharray="3 3"`.
- Axis ticks: `stroke="#64748b"`, `fontSize={11}`.
- Tooltips: `backgroundColor: '#f8fbff'`, `border: '1px solid rgba(255,255,255,0.9)'`, `borderRadius: '14px'`, `boxShadow: '0 8px 20px rgba(148,163,184,0.3)'`, `color: '#0f172a'`.

---

## 5. Mobile-First Adaptation Prompt (Ready for Google Stitch)
Use the prompt below inside **Google Stitch** to generate native-feeling phone screens (`390×844` / `9:16`) matching NutriPulse AI's visual language:

> **Prompt for Google Stitch:**
> Design a mobile-first iOS/Android fitness & AI nutrition app named **NutriPulse AI** (`390px` phone viewport, `9:16`) in a **Soft Neumorphic Light UI** with a cool icy-blue mesh canvas (`#e8eef6`), elevated white-slate soft shadow cards (`#f8fbff` to `#edf2f8`, `28px` corner radius, crisp `1px` white highlight border), recessed `#e6ecf4` inner containers/tracks, dark slate headings (`#0f172a`), **Sora** headings, **Plus Jakarta Sans** body text, **JetBrains Mono** tabular numbers, and a signature **Royal Blue to Cyan gradient (`#2563eb` → `#3b82f6` → `#06b6d4`)** for primary pill buttons and progress rings.
>
> Include a compact mobile sticky top bar (`NutriPulse AI` flame logo + calorie target subtitle on left; streak `Xd` chip, hydration `%` chip, notification bell with badge, and profile avatar on right) and a fixed bottom 5-slot navigation bar (`Today`, `AI Coach`, elevated center floating gradient `Scan AI` camera button, `Meals`, `Workouts`) with safe bottom spacing.
>
> Generate crisp mobile screens for:
> 1. **Login / Sign Up Screen**: Brand mark, centered soft neumorphic card with `Login | Sign Up` pill toggle, minimal underline inputs (`Full Name`, `username@mail.com`, `Password` with eye toggle), `Forget Password?`, full-width gradient pill CTA, `Continue with Google` soft button, and `Continue in Local Guest Mode →`.
> 2. **Today Dashboard**: Compact Hero Calorie Ring (`kcal left` in center + Eat / Burn Goal / BMI pills), 2x2 macro progress bars (`Protein`, `Carbs`, `Fat`, `Fiber`), `Quick Actions` (`Scan Meal AI`, `Ask AI Coach`, `+ Log Verified Food`), `Hydration` quick `+250 ml Glass` card, collapsible/stacked **BMI & Calorie Burn/Eat Planner** with WHO color gauge (`Underweight / Normal / Overweight / Obese`), Weight & BMI Recharts cards, and Today's Food Journal list with meal tags and delete action.
> 3. **Scan AI & Food Logger**: Camera/upload dropzone, meal notes input, meal-type chips, AI macro breakdown card with Health Score badge, and `Log Meal` primary CTA.
> 4. **AI Nutrition Coach**: Mobile chat thread with assistant/user bubbles, quick nutrition prompt chips, bottom composer bar above safe area, and top session history drawer trigger.
> 5. **Meals & Prep + Workouts**: Horizontal scrollable `Mon–Sun` day pills, meal cards with `Prep mins` & quick `Log` button, batch-prep timer, grocery checklist, and workout exercise set-tracker cards with rest countdown banner.
