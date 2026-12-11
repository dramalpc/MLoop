# MLoop

![MLoop icon](icon-128.png)

**Keep AI going.** · Developed by Amalyze Digital

[**Download MLoop (ZIP)**](https://github.com/dramalpc/MLoop/archive/refs/heads/main.zip)

MLoop is a free, lightweight Chrome extension that automatically sends a message of your choice to an existing ChatGPT conversation at a time interval you choose. No coding or API key is needed. Desktop Chrome 120+ is required.

## 1. What can I use MLoop for?

- Continue a long coding or debugging session without manually typing a follow-up every time.
- Ask ChatGPT to proceed with the next batch of a research, writing or study task.
- Send a periodic check-in prompt to a conversation you are supervising.

For example, choose `Continue`, set the interval to 30 minutes and press **Start**. MLoop attempts to send the message every 30 minutes. If ChatGPT appears busy or you have an unsent draft, it skips that attempt and waits for the next scheduled interval. It does not check whether the overall task is finished.

## 2. Download MLoop

**Requirements:** Desktop Google Chrome 120 or newer on Windows, macOS or Linux; an existing signed-in ChatGPT conversation at `chatgpt.com`. Mobile Chrome is not supported.

1. Click [Download MLoop (ZIP)](https://github.com/dramalpc/MLoop/archive/refs/heads/main.zip).
2. Alternatively, open the [official GitHub repository](https://github.com/dramalpc/MLoop), click the green **Code** button, then **Download ZIP**.
3. Find the downloaded `MLoop-main.zip` in your Downloads folder.

The repository archive is directly installable after extraction. MLoop is not currently distributed through the Chrome Web Store.

## 3. Install MLoop in Chrome

1. **Extract the ZIP.** On Windows, right-click and choose **Extract All**. On macOS, double-click the ZIP. On Linux, right-click and choose **Extract Here** (wording varies).
2. Move the extracted `MLoop-main` folder somewhere permanent, such as Documents. Open it and confirm that `manifest.json` is inside. Do not select the ZIP itself.
3. Open Chrome. In the address bar, type `chrome://extensions` and press Enter.
4. Turn on **Developer mode** in the top-right area.
5. Click **Load unpacked**.
6. Select the folder that directly contains `manifest.json`, then confirm the folder selection. MLoop should appear on the extensions page.
7. Click Chrome's puzzle-piece **Extensions** icon, then click the pin next to **MLoop** so it stays visible on your toolbar.
8. Refresh your ChatGPT tab if it was already open.

Do not delete or move the installed folder afterward. Chrome loads the files from that folder. Install only a package you trust; unpacked extensions are not reviewed by the Chrome Web Store.

Official Chrome reference: [Load an unpacked extension](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked).

## 4. Start using MLoop

1. Open [ChatGPT](https://chatgpt.com/) and select an **existing conversation**. For a brand-new chat, send the first message yourself so it has its own conversation URL.
2. Click the MLoop icon in Chrome's toolbar.
3. In **Message to send**, type the follow-up text you want. The default is `Continue`.
4. In **Repeat every**, select an interval. Available presets: 1, 5, 10, 15, 30, 45 minutes, 1 hour or 2 hours. Choose **Custom interval…** to enter any whole number from 1 to 1440 minutes.
5. Press **Start**. The badge should show **ON**, and **Next attempt** should show the scheduled time.
6. For your first test, use a harmless conversation and click **Send now (test)** while ChatGPT is idle. Check that your message actually appears in the conversation. This immediate test does not reset the periodic schedule.
7. Close the popup if you like; keep Chrome and the selected conversation tab open, and keep the computer awake.

To change the interval or message, press **Stop**, edit the settings, then press **Start** again.

### Example: 30-minute schedule

| Time | Action |
| --- | --- |
| 10:00 PM | You press Start. |
| 10:30 PM | First attempt; ChatGPT is idle, so MLoop tries to send. |
| 11:00 PM | ChatGPT is busy; MLoop skips this attempt. |
| 11:30 PM | ChatGPT is idle; MLoop tries again. |
| 12:00 AM onward | Repeats until stopped. |

Times are illustrative. Chrome scheduling and device activity can delay attempts. Missed busy intervals are not queued for immediate delivery.

### Example follow-up message

> Continue from where you stopped. Complete the remaining tasks without repeating completed work. If everything is complete or you need my approval, report that clearly and do not start unrelated work.

This prompt does not make MLoop stop automatically. Use a safe, bounded task and check progress periodically. Do not use it to approve sensitive actions unattended.


## Project Automation (2.0.0 preview)

Auto Continue remains available. Project Automation is opt-in and supports a bounded sequence of new chats within one selected project.

1. Open your project home or project-scoped conversation in desktop Chrome. Copy the project home URL (format: `https://chatgpt.com/g/g-p-…/project`).
2. Choose **Project Automation (preview)**. Paste the URL, enter your recovery prompt, interval and maximum new chats (1–20).
3. The project must already have a durable checkpoint workflow. MLoop appends a unique handover protocol to prompts, asking the assistant to save and re-read a checkpoint before requesting a new chat.
4. Confirm authorization and Start. On project home, the first recovery attempt is scheduled shortly afterward. In an existing scoped chat, the next interval or Send now (test) sends the follow-up if idle.
5. A valid standalone handover marker opens a new tab at the same project home. After checking for an empty project composer, MLoop submits recovery once. It resumes only if the new project-scoped URL and rendered recovery message are verified. Old tabs remain open.
6. Stop ends the run. Keep Chrome awake. Test on harmless data first.

**Compatibility:** Project routes and composer selectors are undocumented UI assumptions. Generic `/c/…` URLs and unsupported layouts pause. Checkpoints, model choice and task completion are not independently verified. Assistant-reported markers are attestations. Do not use handovers to bypass usage limits. MLoop pauses on detected limits, blockers, unexpected dialogs and uncertain sends. No automated approvals. Browser restart stops the run. No new host permissions.

## 5. Stop the extension

Click the MLoop toolbar icon and press **Stop**. The badge changes to **OFF**. Closing the selected tab or navigating it to another conversation also stops the run. A browser restart does not resume an active run automatically. Only one conversation can be scheduled at a time.

MLoop does not detect overall task completion. It can continue sending after the task is finished until you stop it. It cannot bypass ChatGPT rate limits or guarantee delivery, progress or completion.

## 6. Troubleshooting

| Problem / status | What to do |
| --- | --- |
| Load unpacked is missing | Enable Developer mode on `chrome://extensions`. Managed devices may restrict this. |
| Manifest missing or unreadable | Extract the ZIP and choose the actual folder containing `manifest.json`. |
| Open an existing ChatGPT conversation first | Send the first message manually or open a saved chat, then Start. |
| Skipped: ChatGPT is responding | Wait for the response to finish. The next interval will attempt again. |
| Skipped: unsent draft present / attachment present | Finish or remove the draft/attachment yourself if you no longer need it. |
| Message box not found / Send button failed | Stop MLoop, refresh ChatGPT, check the composer, then retry with Send now. If a draft remains, inspect it before sending. |
| Injection failed | Verify the tab is on `chatgpt.com`, MLoop is enabled, and site access is allowed. Refresh and retry. |
| ON but nothing happens | Check Next attempt, Last attempt and the status message. Keep Chrome open, the computer awake and the target tab open. |
| Sent: composer cleared | This is a local indication, not server confirmation. Verify the message actually appears in the conversation. |
| ChatGPT usage limit reached | Stop MLoop and wait for your normal usage allowance. It cannot bypass limits. |

If the issue persists, share the MLoop version, Chrome version and a screenshot of the popup status at [GitHub Issues](https://github.com/dramalpc/MLoop/issues). Remove personal or confidential information from screenshots.

## 7. Update or uninstall

**Update:** Stop MLoop. Download and extract the latest ZIP to a separate permanent folder. In `chrome://extensions`, remove the old copy, then use **Load unpacked** on the new folder. Refresh ChatGPT and start a new run. Avoid keeping multiple copies active. Unpacked installations do not receive automatic GitHub updates.

**Uninstall:** Stop MLoop, open `chrome://extensions`, click **Remove** on the MLoop card and confirm. You can then delete the extracted folder.

## 8. Privacy and permissions

MLoop uses Chrome's alarms to schedule attempts, session storage for active-run settings and scripting access to interact with the selected ChatGPT tab. Its host permission is limited to `https://chatgpt.com/*`. The extension has no external backend, analytics or API key; it does not collect chat history. Messages you send are still processed by ChatGPT normally. The active schedule is stored locally for the current browser session.

Busy-state and message-box detection depend on ChatGPT's website interface. Changes to that interface may cause missed or failed sends. Keep an eye on the status, and report problems rather than assuming a task has been completed.

See the [privacy policy](https://github.com/dramalpc/MLoop/blob/main/PRIVACY.md) for more details.

## About Amalyze Digital

**Thoughtfully built. Purposefully designed.**

An independent digital development brand focused on building practical, intuitive applications for productivity, education and everyday life.

MLoop is an independent extension and is not affiliated with or endorsed by OpenAI or Google. The source is available under the [MIT License](https://github.com/dramalpc/MLoop/blob/main/LICENSE).

© 2026 Amalyze Digital.
