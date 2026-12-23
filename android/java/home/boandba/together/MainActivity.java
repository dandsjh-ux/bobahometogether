package home.boandba.together;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteException;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.DocumentsContract;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;

/** Tap the icon: the server starts, and the game opens in the browser. Come back here to switch it off, and for copies and updates. */
public final class MainActivity extends Activity {
    static final String LOOK = "look"; // from the note at the top: show this screen, don't open the game
    private static final int PICK = 7, ASK = 8;
    private static final int INK = 0xFF4A2F24, SOFT = 0xFF8A6A58, LEAF = 0xFF4F8F4A, BERRY = 0xFFD9486E, CARD = 0xFFFFFFFF, LINE = 0xFFEAD9BC;

    private final Handler main = new Handler(Looper.getMainLooper());
    private TextView head, where, hint, note, play, off, update, copy, back, power;
    private boolean opening, here, working;
    private Uri picked;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        build();
        boolean ours = LOOK.equals(getIntent().getAction());
        if (b == null && !ours) begin();
        if (b != null) opening = b.getBoolean("opening");
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (!LOOK.equals(i.getAction())) begin(); }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putBoolean("opening", opening); }
    @Override protected void onResume() { super.onResume(); here = true; GameService.watcher = this::draw; draw(); }
    @Override protected void onPause() { here = false; GameService.watcher = null; super.onPause(); }

    // ------------------------------------------------------------ starting
    /** The icon was tapped: start the server, then open the game as soon as it answers. */
    private void begin() {
        opening = true;
        String need = Build.VERSION.SDK_INT >= 33 ? Manifest.permission.POST_NOTIFICATIONS : Build.VERSION.SDK_INT <= 29 ? Manifest.permission.WRITE_EXTERNAL_STORAGE : null;
        if (need != null && checkSelfPermission(need) != PackageManager.PERMISSION_GRANTED && !getPreferences(0).getBoolean("asked", false)) { getPreferences(0).edit().putBoolean("asked", true).apply(); requestPermissions(new String[] {need}, ASK); return; }
        on();
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { if (code == ASK) on(); }

    private void on() { if (!working && GameService.state != GameService.State.STOPPING) GameService.start(this); draw(); }

    static Intent game(Context c) {
        // The browser uses the same tab again for this app, so there is never a second copy of the game in another tab.
        return new Intent(Intent.ACTION_VIEW, Uri.parse(Game.HERE)).addCategory(Intent.CATEGORY_BROWSABLE).putExtra("com.android.browser.application_id", c.getPackageName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    private void browser() { opening = false; try { startActivity(game(this)); } catch (ActivityNotFoundException e) { say(getString(R.string.nobrowser)); } }

    // ------------------------------------------------------------ what the screen shows
    private void draw() {
        GameService.State s = GameService.state;
        boolean on = s == GameService.State.ON, idle = s == GameService.State.OFF || s == GameService.State.TROUBLE;
        head.setText(s == GameService.State.TROUBLE ? R.string.oops : on ? R.string.open : idle ? R.string.closed : s == GameService.State.STOPPING ? R.string.saving : R.string.waking);
        String a = GameService.address;
        where.setVisibility(on && !a.isEmpty() ? View.VISIBLE : View.GONE);
        where.setText(a.replace("http://", ""));
        hint.setText(s == GameService.State.TROUBLE ? GameService.trouble : on ? a.isEmpty() ? getString(R.string.nowifi) : getString(R.string.how) + (GameService.players > 0 ? "\n" + getResources().getQuantityString(R.plurals.playing, GameService.players, GameService.players) : "") : idle ? getString(R.string.safe) : getString(R.string.moment));
        play.setText(on ? R.string.play : R.string.start);
        able(play, (on || idle) && !working);
        off.setVisibility(on ? View.VISIBLE : View.GONE);
        for (TextView t : new TextView[] {update, copy, back}) able(t, (on || idle) && !working);
        PowerManager p = (PowerManager) getSystemService(POWER_SERVICE);
        power.setVisibility(p.isIgnoringBatteryOptimizations(getPackageName()) ? View.GONE : View.VISIBLE);
        if (on && opening && here && !working) browser();
    }

    private void able(TextView t, boolean yes) { t.setEnabled(yes); t.setAlpha(yes ? 1 : 0.45f); }
    private void say(String s) { note.setText(s); note.setVisibility(s.isEmpty() ? View.GONE : View.VISIBLE); }

    // ------------------------------------------------------------ jobs that take a moment
    private interface Job { String run() throws Exception; }

    private void work(int first, Job j) {
        if (working) return;
        working = true;
        say(getString(first));
        draw();
        new Thread(() -> {
            String s;
            try { s = j.run(); } catch (Exception e) { s = getString(R.string.failed) + " (" + e.getMessage() + ")"; }
            String t = s;
            main.post(() -> { working = false; say(t); draw(); });
        }, "work").start();
    }

    /** Switches the server off and waits for it. Returns whether it was on. */
    private boolean rest() throws InterruptedException {
        if (GameService.state == GameService.State.OFF || GameService.state == GameService.State.TROUBLE) return false;
        main.post(() -> GameService.stop(this));
        for (int i = 0; i < 300 && GameService.state != GameService.State.OFF; i++) Thread.sleep(100);
        if (GameService.state != GameService.State.OFF) throw new InterruptedException(getString(R.string.noclose));
        return true;
    }

    private void wake() throws InterruptedException {
        main.post(() -> GameService.start(this));
        Thread.sleep(300);
        for (int i = 0; i < 600 && GameService.state == GameService.State.STARTING; i++) Thread.sleep(100);
    }

    private void renew() {
        work(R.string.looking, () -> {
            Game.prepare(this);
            String is = Game.version(Game.root(this)), want;
            try { want = Game.newest(); } catch (IOException e) { return getString(R.string.offline); }
            if (want.equals(is)) return getString(R.string.newest);
            main.post(() -> say(getString(R.string.fetching)));
            File next;
            try { next = Game.fetch(this); } catch (IOException e) { return getString(R.string.offline); }
            if (Game.version(next).equals(is)) { Game.wipe(next); return getString(R.string.newest); }
            int[] code = new int[1];
            Game.task(this, code, "--backup");
            boolean was = rest();
            Game.install(this, next);
            if (was) wake();
            return getString(!Game.version(Game.root(this)).equals(is) ? R.string.updated : R.string.undone);
        });
    }

    private void save() {
        work(R.string.copying, () -> {
            Game.prepare(this);
            int[] code = new int[1];
            String s = Game.task(this, code, "--backup");
            if (code[0] == 5) return getString(R.string.nothing);
            if (code[0] != 0) throw new IOException(s);
            return getString(s.contains("and also:") ? R.string.copied : R.string.inside);
        });
    }

    private void choose() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        // Straight to the copies: those of Termux are in Downloads/BoAndBa, ours are in Downloads/BoAndBa-app.
        File all = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        boolean termux = new File(all, "BoAndBa").isDirectory(), ours = new File(all, "BoAndBa-app").isDirectory();
        if (Build.VERSION.SDK_INT >= 26) i.putExtra(DocumentsContract.EXTRA_INITIAL_URI, DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Download" + (termux == ours ? "" : termux ? "/BoAndBa" : "/BoAndBa-app")));
        try { startActivityForResult(i, PICK); } catch (ActivityNotFoundException e) { say(getString(R.string.failed)); }
    }

    @Override protected void onActivityResult(int code, int result, Intent i) {
        if (code != PICK || result != RESULT_OK || i == null || i.getData() == null) return;
        picked = i.getData();
        new AlertDialog.Builder(this).setTitle(R.string.sure).setMessage(R.string.aside).setPositiveButton(R.string.yes, (d, w) -> restore(picked)).setNegativeButton(R.string.no, null).show();
    }

    private void restore(Uri from) {
        work(R.string.bringing, () -> {
            File f = new File(getCacheDir(), "chosen.db");
            try {
                try (InputStream in = getContentResolver().openInputStream(from)) { if (in == null) throw new IOException("empty"); Game.write(in, f, 1L << 30); }
                int homes = homes(f);
                if (homes < 1) return getString(R.string.notours);
                Game.prepare(this);
                rest();
                int[] code = new int[1];
                String s = Game.task(this, code, "--restore", f.getPath());
                if (code[0] != 0) throw new IOException(s);
            } finally { SQLiteDatabase.deleteDatabase(f); }
            wake();
            return getString(R.string.restored);
        });
    }

    /** How many homes a chosen file holds; 0 when it is something else. */
    private static int homes(File f) {
        try (SQLiteDatabase d = SQLiteDatabase.openDatabase(f.getPath(), null, SQLiteDatabase.OPEN_READONLY, x -> { }); Cursor c = d.rawQuery("select count(*) from homes", null)) { return c.moveToFirst() ? c.getInt(0) : 0; } catch (SQLiteException e) { return 0; }
    }

    private void unlimited() {
        try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); } catch (ActivityNotFoundException e) { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); }
    }

    // ------------------------------------------------------------ building it
    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private void build() {
        LinearLayout all = column();
        all.setGravity(Gravity.CENTER_HORIZONTAL);
        all.setPadding(dp(20), dp(12), dp(20), dp(20));
        ImageView pic = new ImageView(this);
        pic.setImageResource(R.drawable.header);
        pic.setContentDescription(getString(R.string.app));
        pic.setAdjustViewBounds(true);
        all.addView(pic, new LinearLayout.LayoutParams(dp(250), ViewGroup.LayoutParams.WRAP_CONTENT));
        LinearLayout card = column();
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        card.setPadding(dp(20), dp(14), dp(20), dp(18));
        card.setBackground(shape(CARD, LINE, 26));
        head = text(24, INK, true);
        where = text(30, BERRY, true);
        where.setTextIsSelectable(true);
        hint = text(18, SOFT, false);
        card.addView(head);
        card.addView(where, gap(4));
        card.addView(hint, gap(4));
        play = button(LEAF, 0xFFFFFFFF, 24, 72);
        play.setOnClickListener(v -> { if (GameService.state == GameService.State.ON) browser(); else begin(); });
        card.addView(play, gap(14));
        off = button(0xFFF6E7CB, INK, 19, 60);
        off.setText(R.string.off);
        off.setOnClickListener(v -> { opening = false; GameService.stop(this); });
        card.addView(off, gap(12));
        LinearLayout.LayoutParams wide = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        wide.topMargin = dp(10);
        all.addView(card, wide);
        note = text(18, INK, false);
        note.setPadding(dp(18), dp(14), dp(18), dp(14));
        note.setBackground(shape(0xFFFFE9B8, 0xFFF4B740, 18));
        note.setVisibility(View.GONE);
        all.addView(note, gap(14));
        copy = small(R.string.copy, v -> save());
        back = small(R.string.back, v -> choose());
        update = small(R.string.update, v -> renew());
        power = small(R.string.power, v -> unlimited());
        pair(all, copy, back);
        pair(all, update, power);
        // Never wider than a page, and in the middle of a large tablet.
        LinearLayout mid = new LinearLayout(this);
        mid.setGravity(Gravity.CENTER_HORIZONTAL);
        int w = Math.min(getResources().getDisplayMetrics().widthPixels, getResources().getDisplayMetrics().heightPixels);
        mid.addView(all, new LinearLayout.LayoutParams(Math.min(w, dp(660)), ViewGroup.LayoutParams.WRAP_CONTENT));
        ScrollView s = new ScrollView(this);
        s.setFillViewport(true);
        s.setBackgroundColor(0xFFFFF7E8);
        s.addView(mid);
        setContentView(s);
    }

    private LinearLayout column() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }
    private LinearLayout.LayoutParams gap(int top) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT); p.topMargin = dp(top); return p; }
    private GradientDrawable shape(int fill, int line, int round) { GradientDrawable g = new GradientDrawable(); g.setColor(fill); g.setCornerRadius(dp(round)); if (line != 0) g.setStroke(dp(2), line); return g; }

    private TextView text(int size, int colour, boolean bold) {
        TextView t = new TextView(this);
        t.setTextSize(size);
        t.setTextColor(colour);
        t.setGravity(Gravity.CENTER);
        t.setLineSpacing(0, 1.12f);
        t.setTypeface(Typeface.create("sans-serif-rounded", bold ? Typeface.BOLD : Typeface.NORMAL));
        return t;
    }

    private TextView button(int fill, int ink, int size, int high) {
        TextView t = text(size, ink, true);
        t.setMinHeight(dp(high));
        t.setPadding(dp(18), dp(8), dp(18), dp(8));
        t.setBackground(new RippleDrawable(ColorStateList.valueOf(0x33000000), shape(fill, 0, 20), null));
        t.setClickable(true);
        t.setFocusable(true);
        return t;
    }

    /** Two buttons beside each other, or below each other on a phone. When one is hidden, the other takes the whole line. */
    private void pair(LinearLayout to, View a, View b) {
        boolean slim = getResources().getConfiguration().smallestScreenWidthDp < 520;
        LinearLayout row = slim ? column() : new LinearLayout(this);
        for (View v : new View[] {a, b}) {
            LinearLayout.LayoutParams p = slim ? gap(v == a ? 0 : 10) : new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1);
            if (!slim && v == b) p.leftMargin = dp(10);
            row.addView(v, p);
        }
        to.addView(row, gap(10));
    }

    private TextView small(int label, View.OnClickListener l) {
        TextView t = button(CARD, INK, 18, 58);
        t.setText(label);
        t.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22000000), shape(CARD, LINE, 20), null));
        t.setOnClickListener(l);
        return t;
    }
}
