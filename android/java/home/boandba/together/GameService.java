package home.boandba.together;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Keeps the game's server going while the tablet does other things, and starts it again if Android closes it. */
public final class GameService extends Service {
    enum State { OFF, STARTING, ON, STOPPING, TROUBLE }

    static final String STOP = "stop";
    static volatile State state = State.OFF;
    /** The address for the other device, how many are playing, and what went wrong. */
    static volatile String address = "", trouble = "";
    static volatile int players = 0;
    static Runnable watcher; // the open screen, if there is one
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    private volatile Process process;
    private volatile boolean stopping;
    private Thread runner;
    private PowerManager.WakeLock awake;
    private WifiManager.WifiLock wifi;
    private String shown = "";

    static void start(Context c) {
        Intent i = new Intent(c, GameService.class);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    static void stop(Context c) { if (state != State.OFF && state != State.TROUBLE) c.startService(new Intent(c, GameService.class).setAction(STOP)); }

    static void set(State s) { state = s; if (s != State.ON) players = 0; tell(); }
    private static void tell() { MAIN.post(() -> { if (watcher != null) watcher.run(); }); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        show();
        if (i != null && STOP.equals(i.getAction())) { halt(); return START_NOT_STICKY; }
        if (runner == null) { stopping = false; set(State.STARTING); hold(); runner = new Thread(this::run, "game"); runner.start(); }
        return START_STICKY;
    }

    /** Ask the server to save and close. It has 25 seconds; the database is safe either way. */
    private void halt() {
        if (runner == null) { over(); return; }
        if (stopping) return;
        stopping = true;
        set(State.STOPPING);
        show();
        new Thread(() -> {
            Process p = process;
            if (p == null) return;
            hush(p);
            try { if (Build.VERSION.SDK_INT >= 26) { if (!p.waitFor(28, TimeUnit.SECONDS)) p.destroyForcibly(); } else p.waitFor(); } catch (InterruptedException ignored) { }
        }, "stop").start();
    }

    /** The server listens to this line. When it goes quiet, whether we close it here or Android removes the app, the server saves everything and stops. */
    private static void hush(Process p) { try { p.getOutputStream().close(); } catch (IOException ignored) { } }

    // ------------------------------------------------------------ the server
    private void run() {
        String bad = "";
        int fast = 0, busy = 0;
        boolean undone = false;
        try {
            Game.prepare(this);
            while (!stopping) {
                long t0 = System.currentTimeMillis();
                boolean[] seen = {false};
                Process p = Game.node(this).start();
                process = p;
                if (stopping) hush(p);
                Thread look = new Thread(() -> look(p, seen), "look");
                look.start();
                keep(p);
                int code = p.waitFor();
                look.interrupt();
                process = null;
                if (stopping || code == 0) break;
                if (code == 3) { // the door is taken: perhaps an older server that is still closing
                    boolean ours = Game.health() != null;
                    if (++busy < (ours ? 3 : 7)) { Thread.sleep(1500); continue; }
                    bad = getString(ours ? R.string.busy : R.string.taken);
                    break;
                }
                if (code == 4) { bad = getString(R.string.database); break; }
                fast = System.currentTimeMillis() - t0 < 8000 ? fast + 1 : 0;
                if (fast >= 3 && !seen[0] && !undone && Game.undo(this)) { undone = true; fast = 0; continue; }
                if (fast >= 5) { bad = getString(R.string.closing); break; }
                set(State.STARTING);
                show();
                Thread.sleep(1500);
            }
        } catch (IOException e) {
            bad = getString(R.string.nostart) + " (" + e.getMessage() + ")";
        } catch (InterruptedException ignored) { }
        String why = bad;
        MAIN.post(() -> { trouble = why; runner = null; over(); });
    }

    /** What the server says goes into a small file, in case something needs looking into. */
    private void keep(Process p) throws IOException {
        File f = Game.log(this);
        try (BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream(), StandardCharsets.UTF_8)); OutputStream o = new FileOutputStream(f, f.length() < 200000)) {
            for (String l; (l = r.readLine()) != null; ) if (!l.trim().isEmpty()) { o.write((l + "\n").getBytes(StandardCharsets.UTF_8)); o.flush(); }
        } catch (IOException e) { if (!stopping && p == process) android.util.Log.w("BoAndBa", "log", e); }
    }

    /** Asks the server how it is: often at first, then now and then for the address and the number of players. */
    private void look(Process p, boolean[] seen) {
        try {
            while (p == process || process == null) {
                String h = Game.health();
                if (stopping) return;
                if (h != null && h.contains("\"" + Game.RUN + "\"") && p == process) {
                    seen[0] = true;
                    String a = "";
                    int n = 0;
                    try { JSONObject j = new JSONObject(h); JSONArray w = j.optJSONArray("where"); if (w != null && w.length() > 0) a = w.getString(0); n = j.optInt("players"); } catch (JSONException ignored) { }
                    boolean news = state != State.ON || !a.equals(address) || n != players;
                    address = a;
                    trouble = "";
                    state = State.ON;
                    players = n;
                    if (news) { tell(); MAIN.post(this::show); }
                }
                Thread.sleep(seen[0] ? 4000 : 200);
            }
        } catch (InterruptedException ignored) { }
    }

    private void over() {
        set(trouble.isEmpty() || stopping ? State.OFF : State.TROUBLE);
        if (awake != null && awake.isHeld()) awake.release();
        if (wifi != null && wifi.isHeld()) wifi.release();
        stopForeground(true);
        stopSelf();
    }

    @Override public void onDestroy() {
        Process p = process;
        stopping = true;
        if (p != null) hush(p);
        if (state != State.TROUBLE) set(State.OFF);
        super.onDestroy();
    }

    /** While the game is on, the tablet's screen may go dark, but the game and the Wi-Fi stay awake for the other player. */
    private void hold() {
        if (awake == null) { awake = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "boandba:game"); awake.setReferenceCounted(false); }
        awake.acquire();
        WifiManager w = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        if (wifi == null && w != null) { wifi = w.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "boandba:game"); wifi.setReferenceCounted(false); }
        if (wifi != null) wifi.acquire();
    }

    // ------------------------------------------------------------ the note at the top of the tablet
    private void show() {
        NotificationManager m = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) { NotificationChannel c = new NotificationChannel("game", getString(R.string.channel), NotificationManager.IMPORTANCE_LOW); c.setShowBadge(false); m.createNotificationChannel(c); }
        String title = getString(stopping ? R.string.saving : state == State.ON ? R.string.open : R.string.waking), text = stopping ? "" : address.isEmpty() ? getString(R.string.tap) : getString(R.string.other, address);
        int f = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "game") : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.paw).setColor(0xFFD9486E).setContentTitle(title).setContentText(text).setOngoing(true).setShowWhen(false);
        b.setContentIntent(PendingIntent.getActivity(this, 1, new Intent(this, MainActivity.class).setAction(MainActivity.LOOK), f));
        if (!stopping) {
            Icon i = Icon.createWithResource(this, R.drawable.paw);
            b.addAction(new Notification.Action.Builder(i, getString(R.string.play), PendingIntent.getActivity(this, 2, MainActivity.game(this), f)).build());
            b.addAction(new Notification.Action.Builder(i, getString(R.string.off), PendingIntent.getService(this, 3, new Intent(this, GameService.class).setAction(STOP), f)).build());
        }
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        Notification n = b.build();
        String now = title + text;
        if (now.equals(shown)) { if (runner != null) return; }
        shown = now;
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE); else startForeground(1, n);
    }
}
