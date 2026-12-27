<div align="center">

# 🧭 Cron Compass

**Understand a crontab without running a single command.**

One HTML file · Works offline · No dependencies · No telemetry

[🚀 Quick start](#-quick-start) · [🔎 Example](#-example) · [🔒 Privacy](#-privacy) · [📦 v1.1.0 notes](CHANGELOG.md)

</div>

![Cron Compass in dark mode showing three jobs, a weekday schedule and its next five runs](docs/cron-compass.png)

## 🚀 Quick start

1. Download [index.html from the latest release](https://github.com/ikelaiah/cron-compass/releases/latest/download/index.html) or use **Download raw file** on [the source](index.html).
2. Open the saved file in a modern browser. You can disconnect from the internet.
3. Paste one or more Linux user crontab entries and select **Analyze** or press **Ctrl + Enter** / **⌘ + Enter**.
4. Select a job to inspect it. Select an error to edit the offending field when it can be identified.

Try **Examples → Multiple jobs** to explore the interface without pasting your own data.

## 🔎 Example

```crontab
# Weekday sync, nightly backup and a monthly report
*/15 * * * 1-5 /usr/bin/python3 /opt/scripts/sync.py >> /var/log/sync.log 2>&1
0 2 * * * /opt/backup.sh
30 8 1 * * /usr/bin/node /app/report.js
```

| Line | Schedule | What to check |
| --- | --- | --- |
| 2 | Every 15 minutes on weekdays | Can a sync take longer than 15 minutes? |
| 3 | Daily at 02:00 | Does the server observe daylight saving time? |
| 4 | First day of each month at 08:30 | Is the server using the expected time zone? |

In the first job, `>>` appends standard output to the log. The following `2>&1` sends errors to that same destination. Order matters. Moving `2>&1` before the append would leave errors going to the original standard output.

## 🟧 Find the Friday collision

Select **Examples → Friday collision**. The first two jobs run every 15 minutes. One runs Monday through Friday and the other runs Friday through Sunday. Both include Friday, so they start together **96 times** that day.

1. Find the amber row in the **Weekly heatmap**. Choose an hour to see the exact minutes and line numbers. Use the arrows to explore other weeks.
2. Look at **Shared output**. Both jobs append to the same log. Their messages can interleave even if both jobs succeed.
3. Read the error on line 3. The weekday range `10-1` includes an impossible weekday. Select **Preview suggested fix** to see a valid example and its meaning.
4. Check the proposed schedule before choosing **Apply to line 3**. The preview shows that `MON-FRI` adds 96 shared minutes each day from Monday through Thursday. Friday stays at 96 shared minutes, with peak simultaneous starts rising from two jobs to three. All three write to the same log. Use **Undo** beside the updated row to restore the original line.

<details>
<summary>📷 See the Friday example in light mode</summary>

![The full weekday validation error, a proposed fix and a heatmap with Friday highlighted](docs/friday.png)

</details>

## 🛠️ Inside the inspector

| View | What it shows |
| --- | --- |
| **Crontab overview** | Original line numbers, summaries and errors. A bad line leaves other jobs available. |
| **Schedule** | The meaning of each field and a contextual **Did you know?** tip. |
| **Command** | Common arguments, pipes and redirections in the order they appear. |
| **Diagnostics** | Hints about command lookup, unescaped `%`, discarded output and possible overlapping runs. |
| **Weekly heatmap** | Starts per hour across all valid lines in the selected Monday–Sunday week. Brighter green means more starts. Amber diamonds mark hours containing simultaneous starts. |
| **Next 5 runs** | Upcoming matching minutes in UTC or local time, with the local zone and UTC offsets shown. |

Select the sun for light mode or the moon for dark mode. Reloading returns to dark mode without saving a preference. **Clear** removes the visible input and results. After Clear, loading an example or applying a fix, use **Undo** or press **Ctrl + Z** / **⌘ + Z** in the editor to restore the previous input. This one-step backup lives only in tab memory until you edit again or leave the page.

When you load an example over custom input, **Restore my input** keeps the original draft available as you switch between examples or edit them. **Discard draft** removes that separate backup. Leaving the page clears both backups.

Use **Inspect** to jump to a job and **Back to list** to return. The overview links to collisions and shared output. Editing the input returns the heatmap to the current week. Select a script name in the findings or hour details to find its source. Select a warning count to open that job’s Diagnostics. Select a different job to compare it in the same tab. For the heatmap, use Tab to enter, arrow keys to move between active hours and Enter to inspect one. On narrow screens, scroll horizontally to see later hours.

## 📅 Supported syntax

```text
 30    8    1    *    *     /opt/report.sh
  │    │    │    │    │     └─ optional command
  │    │    │    │    └─────── weekday (0–7, Sunday is 0 or 7)
  │    │    │    └──────────── month (1–12)
  │    │    └───────────────── day of month (1–31)
  │    └────────────────────── hour (0–23)
  └─────────────────────────── minute (0–59)
```

Use wildcards, lists, ranges, steps and three-letter names such as `JAN` and `MON-FRI`. With two restricted day fields, either can trigger a run. For example, `0 9 1 * MON` matches every Monday **and** the first day of every month at 09:00.

- Paste one entry per line. Blank lines, full-line comments and variable assignments are skipped. When the input contains `CRON_TZ`, a notice lists ignored values and the clock used for predictions. Set the prediction clock yourself.
- Use five-field user schedules. Anything after field five is treated as command text. Remove system username fields and convert seconds-based schedules or macros first. Cron Compass flags likely seconds fields and usernames and shows its interpretation. A format warning marks that job’s predictions and the combined weekly analysis as **provisional**. The job stays in the analysis under the five-field interpretation. Invalid entries are excluded. Partial weekly findings show how many jobs were checked and link back to excluded lines. These are best-effort hints. It cannot reliably distinguish a username from a command with the same name.
- The editor accepts batches up to 65,536 characters and jobs up to 4,096 characters per line. All jobs are analyzed together. Use **Show more jobs** to display the next 100 rows.
- Impossible dates such as February 31 are flagged separately from syntax errors. A leading zero seconds field can be removed only if the remaining fields use compatible syntax. Five-field cron cannot represent nonzero seconds. Check Quartz weekday rules separately. Predictions look ahead 40 years. Daylight saving behavior varies by cron daemon. Check server logs for actual execution.
- Command explanations are approximate, especially for nested shell syntax. The overlap hint concerns repeated runs of one job. Collision detection compares exact start minutes across jobs in the displayed week. It cannot measure how long commands run.
- Shared output warnings compare literal paths in common shell redirects across valid jobs, even when the schedules differ. Variables, symlinks and writes inside scripts are outside the check.
- Suggested fixes are examples for malformed fields and common macros. Missing fields and ambiguous inputs may need manual edits. Applying a suggestion changes only the text in the editor and reruns analysis.

## 🔒 Privacy

Analysis runs in the tab’s memory. Cron Compass makes no network requests, writes no browser storage and never executes pasted commands. Input is displayed as plain text.

Remove secrets before pasting. Browser extensions, clipboard history and device policies are outside the app’s control.

## 🧪 Development

Edit `index.html` directly. The UI, styles and analysis engine are embedded in the same file. Run the tests with Node.js 22 or later.

```sh
node --test
```

If local files are blocked, serve the project folder on loopback with Python 3.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open `http://127.0.0.1:3000/` on the same machine. Stop the server with **Ctrl + C**.

Optional browser checks with Playwright and Chromium installed (set `CHROMIUM_PATH` for a system browser)

```sh
node checks/inspection.cjs
node checks/theme.cjs
node checks/release.cjs
```
