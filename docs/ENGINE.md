# How the numbers work

**Starting estimate.** Mifflin-St Jeor times an activity factor. Treated as uncertain by ±300 kcal.

**Trend weight.** Missed days are interpolated, then smoothed with an exponential average (α = 0.15).

**Expenditure.** `average intake − weight slope × 7700 kcal/kg`, over the trailing 28 days. The slope is a least-squares fit to scale readings. The result is blended with a prior, weighted by how certain each is: a week of data barely moves the estimate, a month mostly decides it. The prior is the estimate from 28 days earlier, so no day counts twice.

It updates only with at least 3 weigh-ins spanning 6 days, and food logged on at least 5 days and half of the window. Today is left out because it's still being logged. Days under 40% of expenditure are assumed to be partly logged unless marked complete.

**Targets.** Expenditure plus or minus the chosen weekly rate. Protein is set per kg (weight capped at BMI 27), fat by diet style with a minimum, and carbs fill the rest.

**Limits.** Adults only. No weight-loss plan at or below BMI 18.5, and no goal below it. Coached targets stop at 1,500 kcal (men) and 1,200 kcal (women), or at maintenance if that is lower.

**Known limits.** 7,700 kcal/kg is a population average. Large water shifts (starting low-carb, creatine, menstrual cycle) can skew the estimate for a couple of weeks. Consistent under-logging lowers the estimate by the same amount, so targets still work even though the figure isn't true expenditure.
