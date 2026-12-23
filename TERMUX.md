# The other way: Termux

**The [app](TABLET-SERVER.md) is much easier, and this page is no longer needed for it.** Use Termux only if the app does not work on your tablet. Don't run both at the same time.

One Android tablet runs the game and keeps your home. You both play in a normal web browser: one of you can play on that same tablet, the other one on any tablet or computer on the same Wi-Fi. No account, no cost, and no internet needed once it is set up.

You may switch it off whenever you like. **Nothing is lost.**

## Set it up (only once)

You need the internet for this part.

1. **Install Termux.** On the tablet, open <https://f-droid.org/packages/com.termux/>, scroll to *Download APK*, tap it and open the file. Say yes if Android asks about installing from this source.
   *Please don't use the Termux in the Play Store. It is a different version, and the buttons in step 5 don't work with it.*
2. **Open Termux and paste this line**, then press Enter. (Press and hold on the black screen to paste.)

   ```
   bash -c "$(curl -fsSL https://raw.githubusercontent.com/dandsjh-ux/bobahometogether/main/tablet/install.sh)"
   ```

   If the tablet asks whether Termux may use your files, say **Allow**. That is where the daily copies go.
3. **Let it stay awake.** Open the tablet's Settings, Apps, Termux, Battery, and choose **Unrestricted** (or "Don't optimise"). Otherwise Android may close the game while you play.
4. **Try it.** In Termux, type `bobahome` and press Enter. The game opens in the browser.
5. **Buttons on the home screen (a good idea).** Install **Termux:Widget** from <https://f-droid.org/packages/com.termux.widget/>, the same way as Termux. In Settings, Apps, Termux, allow **Display over other apps**. Then press and hold on an empty part of the home screen, choose Widgets, and drag the Termux:Widget list onto it. You will see:

   | Button | What it does |
   | --- | --- |
   | 1-Start-game | Switches the game on and opens it |
   | 2-Stop-game | Saves everything and switches it off |
   | 3-Save-a-copy | Makes an extra copy in Downloads |
   | 4-Update-game | Fetches the newest version |
   | 5-Put-back-a-copy | Goes back to an older copy |

## Every time you play

1. Tap **1-Start-game** on the tablet. (Or open Termux and type `bobahome`.)
2. On the other device, scan the square code on the game's front page, or type the address written next to it. It looks like `http://192.168.1.23:8830`. Save it as a bookmark.
3. One of you taps **Play as Bo**, the other one **Play as Ba**.
4. When you have finished, tap **2-Stop-game**. You can also just leave it running.

The very first evening waits until you are both there, and every step of the tutorial waits for both of you. After that, either of you may also play alone. The other bear then keeps you company, just as in the game for one.

## What happens when the tablet is switched off

| What happens | What you see | Is anything lost? |
| --- | --- | --- |
| You tap 2-Stop-game | "Your home is having a rest" on both screens | No |
| The tablet restarts, or its battery runs out, while you play | The same. The game waits, and carries on by itself soon after you start it again | No. Each device remembers what the tablet had not written down yet, and hands it over |
| Android closes the game | It starts again by itself after a few seconds. If all of Termux was closed, tap 1-Start-game | No |
| One of you loses the Wi-Fi | That screen waits. The other one can carry on | No |
| You are in the middle of a game for two | It pauses, then carries on with the same score | No |
| You open the game while the tablet is off | The browser can't find the page. Start the game on the tablet, then open it again | No |

The one thing to avoid: if the power goes *and* both browsers are closed within the same few seconds, those last seconds may be missing.

## Where your home is kept

- **The database** is one file inside Termux: `bobahome-data/bobahome.db`. Updating the game never touches it.
- **A copy every day**, the last 14 of them, in the tablet's **Downloads, BoAndBa**. These stay even if you remove Termux.
- **Every morning in the game**, the last 14: Settings, My game, *Go back to an earlier morning*.
- **A spare copy in each browser.** If the tablet ever loses the home, the game offers to put it back.

Now and then, copy the BoAndBa folder to a computer or an online drive. That covers a broken or lost tablet.

**Moving to a new tablet:** copy the BoAndBa folder into Downloads on the new tablet, set it up as above, and tap **5-Put-back-a-copy**.

## Keep the same address

Your router may give the tablet a new address after a while. The bookmark on the other device then stops working. Nothing is lost: just scan the code again.

To stop that from happening, open your router's settings and reserve the tablet's address (often called *DHCP reservation* or *static IP*). In the tablet's Wi-Fi settings for your network, also choose **Use device MAC** (not *randomised MAC*), if you can see that choice.

## If something goes wrong

| Problem | Try this |
| --- | --- |
| The other device can't open the address | Both must be on the same Wi-Fi, and not on a "guest" network. Begin the address with `http://`, not `https://` |
| No Wi-Fi at all | Switch on the tablet's own hotspot, join it with the other device, and scan the new code |
| The game stops when the screen goes dark | Do step 3 above again. On some tablets, also "lock" Termux in the list of recent apps |
| It still gets closed (Android 12 or newer) | In Developer options, switch on **Disable child process restrictions**, if your tablet has it |
| The buttons do nothing | Allow **Display over other apps** for Termux (step 5) |
| "The database would not open" | Tap **5-Put-back-a-copy** and choose the newest one. The old file is put aside, not deleted |
| Anything else | Paste the line from step 2 again. It repairs the game and never touches your home |

There is no password: anybody on your Wi-Fi who knows the address can open the game. Please don't open the port to the internet in your router.

## The same things by typing

In Termux: `bobahome` (start), `bobahome stop`, `bobahome copy`, `bobahome restore`, `bobahome update`.
