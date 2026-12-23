# Your tablet is the server

One Android tablet runs the game and keeps your home, with the app **Bo and Ba's Home**. Tap its icon: the server starts by itself, and the game opens in the tablet's browser. You both play in a normal web browser: one of you on that same tablet, the other one on any tablet, phone or computer on the same Wi-Fi. No account, no cost, and no internet needed once it is installed.

You may switch it off whenever you like. **Nothing is lost.**

## Put the app on the tablet (only once)

The app is one file, `BoAndBa.apk` (65 MB). It needs Android 7 or newer.

1. **On the tablet, tap this: [Download the app](https://github.com/dandsjh-ux/bobahometogether/raw/app/BoAndBa.apk).** If the browser warns that this type of file may be harmful, choose *Download anyway*: it says that about every app file.
2. **Open the file** from the browser's note about the download, or in Files, Downloads. Android asks whether the browser may install other apps: say yes, go back, and tap **Install**. If Play Protect says that it doesn't know this app, tap *More details*, then *Install anyway*. That is normal for an app that isn't from the Play Store.
   *On newer Samsung tablets, "Auto Blocker" may stop you. It is in Settings, Security and privacy. Switch it off, install the app, and switch it on again.*
3. **Open the app.** When it asks to send notifications, say **Allow**. The note at the top of the screen then shows that the game is on, and lets you switch it off.
4. Go back to the app once and tap **Keep running while the screen is off**, then *Allow*. Otherwise Android may close the game while you play.

### Bringing your home over from Termux

If you have already played with the Termux version, do this once. It takes two minutes.

1. Tap **3-Save-a-copy** in Termux, then **2-Stop-game**. The two can't run at the same time.
2. Open the app, and go back to it from the browser.
3. Tap **Bring back a copy, or your home from Termux**. Choose the newest file, for example `bobahome-2026-12-23.db`, in the folder **BoAndBa**.
4. Say **Yes, bring it back**. Your home is there again, and the address for the other device is still the same.

Keep Termux until you have seen your home in the app. After that you don't need it any more. The copies in Downloads stay, even if you remove it.

## Every time you play

1. Tap **Bo and Ba's Home** on the tablet. The game opens in the browser.
2. On the other device, open your bookmark. The first time, scan the square code on the game's front page, or type the address that the app shows, for example `192.168.1.23:8830`.
3. One of you taps **Play as Bo**, the other one **Play as Ba**.
4. When you have finished, tap **Save and switch off**, in the app or in the note at the top of the screen. You can also just leave it running.

The very first evening waits until you are both there, and every step of the tutorial waits for both of you. After that, either of you may also play alone. The other bear then keeps you company, just as in the game for one.

## The buttons in the app

| Button | What it does |
| --- | --- |
| Start the game, Open the game | Switches the server on, and opens the game in the browser |
| Save and switch off | Saves everything and switches it off |
| Save a copy of our home | Makes an extra copy in Downloads, BoAndBa-app |
| Bring back a copy, or your home from Termux | Goes back to an older copy. What you have now is put aside, not deleted |
| Look for a newer version | Fetches the newest game from the internet. Your home stays as it is. If the new one doesn't start, the app goes back to the one before |
| Keep running while the screen is off | Asks Android not to close the game to save battery. The button disappears once that is allowed |

## What happens when the tablet is switched off

| What happens | What you see | Is anything lost? |
| --- | --- | --- |
| You tap Save and switch off | "Your home is having a rest" on both screens | No |
| The tablet restarts, or its battery runs out, while you play | The same. The game waits, and carries on by itself soon after you open the app again | No. Each device remembers what the tablet had not written down yet, and hands it over |
| Android closes the server | The app starts it again by itself after a few seconds | No |
| You swipe the app away | Nothing. It carries on, and the note stays at the top of the screen | No |
| One of you loses the Wi-Fi | That screen waits. The other one can carry on | No |
| You are in the middle of a game for two | It pauses, then carries on with the same score | No |
| You open the bookmark while the tablet is off | The browser can't find the page. Open the app on the tablet, then try again | No |

The one thing to avoid: if the power goes *and* both browsers are closed within the same few seconds, those last seconds may be missing.

## Where your home is kept

- **The database** is inside the app. Updating the game or the app never touches it.
- **A copy every day**, the last 14 of them, in the tablet's **Downloads, BoAndBa-app**.
- **Every morning in the game**, the last 14: Settings, My game, *Go back to an earlier morning*.
- **A spare copy in each browser.** If the tablet ever loses the home, the game offers to put it back.

**If you remove the app, or tap "Clear data" in Android's settings, the database goes with it.** The copies in Downloads stay, and you can bring one back with the button.

Now and then, copy the BoAndBa-app folder to a computer or an online drive. That covers a broken or lost tablet.

**Moving to a new tablet:** copy the newest file from that folder to the new tablet, install the app there, and tap **Bring back a copy**.

## Keep the same address

Your router may give the tablet a new address after a while. The bookmark on the other device then stops working. Nothing is lost: just scan the code again.

To stop that from happening, open your router's settings and reserve the tablet's address (often called *DHCP reservation* or *static IP*). In the tablet's Wi-Fi settings for your network, also choose **Use device MAC** (not *randomised MAC*), if you can see that choice.

## If something goes wrong

| Problem | Try this |
| --- | --- |
| The other device can't open the address | Both must be on the same Wi-Fi, and not on a "guest" network. Begin the address with `http://`, not `https://` |
| No Wi-Fi at all | Switch on the tablet's own hotspot, join it with the other device, and scan the new code |
| "Already running in another app" | Switch the game off in Termux, then tap Start the game |
| The game stops when the screen goes dark | Tap **Keep running while the screen is off** in the app. On some tablets, also "lock" the app in the list of recent apps |
| It still gets closed (Android 12 or newer) | In Developer options, switch on **Disable child process restrictions**, if your tablet has it |
| "The game's database would not open" | Bring back the newest copy. The old file is put aside, not deleted |
| The app doesn't work on your tablet at all | There is [another way, with Termux](TERMUX.md) |

There is no password: anybody on your Wi-Fi who knows the address can open the game. Please don't open the port to the internet in your router.

## A newer app

You will hardly ever need one, because **Look for a newer version** fetches the game itself. If you do, [download the app](https://github.com/dandsjh-ux/bobahometogether/raw/app/BoAndBa.apk) again and install it over the old one, without removing that first. Your home stays.

Google plans to be stricter about apps from outside the Play Store in 2027. Installing a newer app file may then need a [one-time setting](https://developer.android.com/developer-verification/guides/faq#advanced-flow) on the tablet, or a USB cable. An app that is already there keeps working.
