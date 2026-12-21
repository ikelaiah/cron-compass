<div align="center">

# 🧭 Cron Compass

**Understand a crontab without running a single command.**

One HTML file · Works offline · No dependencies · No telemetry

[🚀 Quick start](#-quick-start) · [🔎 Example](#-example) · [🔒 Privacy](#-privacy) · [📦 v1.0.0 notes](CHANGELOG.md)

</div>

![Cron Compass in dark mode showing three jobs, a weekday schedule and its next five runs](docs/cron-compass.png)

## 🚀 Quick start

1. Download [index.html](index.html) using GitHub’s **Download raw file** button.
2. Open the saved file in a modern browser. You can disconnect from the internet.
3. Paste one or more Linux user crontab entries and select **Analyze** or press **Ctrl + Enter** / **⌘ + Enter**.
4. Select a job to inspect it. Select an error to highlight the original line for editing.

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

## 🛠️ Inside the inspector

| View | What it shows |
| --- | --- |
| **Crontab overview** | Original line numbers, summaries and errors. A bad line leaves other jobs available. |
| **Schedule** | The meaning of each field and how the two day fields interact. |
| **Command** | Common arguments, pipes and redirections in the order they appear. |
| **Diagnostics** | Hints about command lookup, unescaped `%`, discarded output and possible overlapping runs. |
| **Next 5 runs** | Upcoming matching minutes in UTC or your browser’s local time. |

Use the sun icon to switch themes. **Clear** removes all pasted entries and results.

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

- Paste one entry per line. Blank lines, full-line comments and variable assignments are skipped. Set the prediction clock yourself, even if the input includes `CRON_TZ`.
- Use five-field user schedules. Anything after field five is treated as command text. Remove system username fields and convert seconds-based schedules or macros first.
- The editor accepts batches up to 65,536 characters and jobs up to 4,096 characters per line.
- Predictions look ahead 40 years. Daylight saving behavior varies by cron daemon. Check server logs for actual execution.
- Command explanations are approximate, especially for nested shell syntax. The overlap hint concerns repeated runs of one job. It does not compare different jobs.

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
