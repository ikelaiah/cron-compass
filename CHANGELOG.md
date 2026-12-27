# 📦 Release notes

## 🧭 v1.1.0

Download [index.html](https://raw.githubusercontent.com/ikelaiah/cron-compass/v1.1.0/index.html) using Save As and open it in a modern browser. Cron Compass runs offline, keeps input in tab memory and never runs your commands.

- Check likely format mistakes, impossible dates and ignored time zones before using predictions. Partial results identify excluded lines. Unsupported Quartz placeholders no longer trigger a guessed repair.
- Review shared minutes, peak simultaneous jobs, collision partners and log destinations before applying a fix. Undo changes or restore your draft after exploring examples.
- Follow line numbers from the heatmap to the editor, move through hours with arrow keys and use Inspect to compare jobs. Collision diamonds remain visible in high contrast.
- See the full local time zone and UTC offsets when a clock change repeats an hour.
- Analyze large batches with repeated schedule patterns grouped internally. The overview displays 100 more jobs at a time while calculations include the full batch.

Cron Compass supports five-field Linux user crontabs. Predictions are static estimates. Verify the server clock, cron implementation and logs before changing production schedules.

## 🧭 v1.0.0

The first release of Cron Compass brings a Linux user crontab inspector to a single offline HTML file.

- Paste multiple jobs, inspect each schedule and jump back to invalid lines.
- Read full validation explanations and contextual cron tips. Preview a suggested correction before changing the editor.
- Explore a weekly heatmap and select an hour to see which lines start together.
- Flag shared output files and possible overwrites across jobs.
- Preview five upcoming runs in UTC or local time.
- Trace common shell redirects and spot possible command or scheduling mistakes.
- Switch between dark and light themes and explore built-in examples.

Open `index.html` in a modern browser. No installation is required. The tool provides static analysis only. It cannot verify execution or read server logs. See the [README](README.md) for syntax, limitations and privacy details.
