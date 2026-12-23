package home.boandba.together;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.os.Build;
import android.os.Environment;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/** The game's files, and the program that serves them: the same build/server.mjs that runs everywhere else, with a copy of Node inside this app. */
final class Game {
    static final int PORT = 8830;
    static final String HERE = "http://localhost:" + PORT + "/";
    private static final String RAW = "https://raw.githubusercontent.com/dandsjh-ux/bobahometogether/main/";
    private static final String ZIP = "https://codeload.github.com/dandsjh-ux/bobahometogether/zip/refs/heads/main";
    /** Only these are ever unpacked from an update. */
    private static final Pattern WANTED = Pattern.compile("index\\.html|manifest\\.webmanifest|(build|fonts|icons)/[\\w-][\\w.-]*");
    private static final String[] NEEDED = {"index.html", "build/server.mjs", "build/game.js", "build/style.css", "build/version.txt"};

    /** Our own server says this word when asked how it is, so that one in another app, such as Termux, is never mistaken for it. */
    static final String RUN = Long.toHexString(new java.security.SecureRandom().nextLong());

    private Game() { }

    static File root(Context c) { return new File(c.getFilesDir(), "game"); }
    static File data(Context c) { return new File(c.getFilesDir(), "bobahome-data"); }
    static File log(Context c) { return new File(c.getFilesDir(), "server.log"); }

    /** Where the daily copies go, so that they stay even if the app is removed. Empty when Android does not allow it. */
    static String copies(Context c) {
        if (Build.VERSION.SDK_INT <= 29 && c.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) return "";
        return new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "BoAndBa-app").getPath();
    }

    static ProcessBuilder node(Context c, String... args) {
        String libs = c.getApplicationInfo().nativeLibraryDir;
        List<String> cmd = new ArrayList<>(Arrays.asList(libs + "/libnode.so", new File(root(c), "build/server.mjs").getPath()));
        cmd.addAll(Arrays.asList(args));
        ProcessBuilder p = new ProcessBuilder(cmd).directory(root(c)).redirectErrorStream(true);
        Map<String, String> e = p.environment();
        e.put("LD_LIBRARY_PATH", libs);
        e.put("HOME", c.getFilesDir().getPath());
        e.put("TMPDIR", c.getCacheDir().getPath());
        e.put("OPENSSL_CONF", "/dev/null");
        e.put("PORT", String.valueOf(PORT));
        e.put("DATA_DIR", data(c).getPath());
        e.put("BACKUP_DIR", copies(c));
        e.put("BOBA_APP", RUN);
        return p;
    }

    /** Runs the server program once with a task such as --backup. Returns what it said, with its exit code in code[0]. */
    static String task(Context c, int[] code, String... args) throws IOException, InterruptedException {
        Process p = node(c, args).start();
        p.getOutputStream().close();
        StringBuilder s = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream(), StandardCharsets.UTF_8))) {
            for (String l; (l = r.readLine()) != null; ) s.append(l).append('\n');
        }
        code[0] = p.waitFor();
        return s.toString().trim();
    }

    // ------------------------------------------------------------ files
    /** Unpacks the game that came with the app: the first time, and when a newer app has been installed. */
    static synchronized void prepare(Context c) throws IOException {
        SharedPreferences k = c.getSharedPreferences("game", 0);
        long app;
        try { app = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).lastUpdateTime; } catch (PackageManager.NameNotFoundException e) { app = 0; }
        File old = new File(c.getFilesDir(), "game.old");
        if (!whole(root(c)) && whole(old)) { wipe(root(c)); if (!old.renameTo(root(c))) throw new IOException("game folder"); }
        if (whole(root(c)) && k.getLong("app", -1) == app) return;
        File next = new File(c.getFilesDir(), "game.new");
        wipe(next);
        unpack(c.getAssets(), "game", next);
        swap(c, next);
        k.edit().putLong("app", app).apply();
    }

    private static void unpack(AssetManager a, String from, File to) throws IOException {
        String[] in = a.list(from);
        if (in != null && in.length > 0) { for (String n : in) unpack(a, from + "/" + n, new File(to, n)); return; }
        File dir = to.getParentFile();
        if (dir != null && !dir.isDirectory() && !dir.mkdirs()) throw new IOException("no room for " + dir);
        try (InputStream i = a.open(from)) { write(i, to, 64L << 20); }
    }

    private static boolean whole(File dir) { for (String f : NEEDED) if (new File(dir, f).length() < 8) return false; return true; }

    /** The new files take the place of the old ones in one go. The old ones stay beside them until the next change. */
    private static void swap(Context c, File next) throws IOException {
        if (!whole(next)) { wipe(next); throw new IOException("Some of the files were missing."); }
        File now = root(c), old = new File(c.getFilesDir(), "game.old");
        wipe(old);
        if (now.exists() && !now.renameTo(old)) throw new IOException("game folder");
        if (!next.renameTo(now)) { if (old.exists()) old.renameTo(now); throw new IOException("game folder"); }
    }

    /** The newest version did not start: go back to the one before. */
    static synchronized boolean undo(Context c) {
        File now = root(c), old = new File(c.getFilesDir(), "game.old");
        if (!whole(old)) return false;
        wipe(now);
        return old.renameTo(now);
    }

    static String version(File dir) {
        try (InputStream i = new FileInputStream(new File(dir, "build/version.txt"))) { return text(i); } catch (IOException e) { return ""; }
    }

    // ------------------------------------------------------------ updates
    static String newest() throws IOException { try (InputStream i = open(RAW + "build/version.txt")) { return text(i); } }

    /** Fetches the newest game into a folder of its own. Nothing changes until install(). */
    static File fetch(Context c) throws IOException {
        File next = new File(c.getFilesDir(), "game.new");
        wipe(next);
        try (ZipInputStream z = new ZipInputStream(open(ZIP))) {
            for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
                String n = e.getName().substring(e.getName().indexOf('/') + 1);
                if (e.isDirectory() || !WANTED.matcher(n).matches()) continue;
                File f = new File(next, n);
                if (!f.getCanonicalPath().startsWith(next.getCanonicalPath() + File.separator)) throw new IOException("odd file name");
                if (!f.getParentFile().isDirectory() && !f.getParentFile().mkdirs()) throw new IOException("no room");
                write(z, f, 64L << 20);
            }
        }
        if (!whole(next)) { wipe(next); throw new IOException("Some of the files were missing."); }
        return next;
    }

    static synchronized void install(Context c, File next) throws IOException { swap(c, next); }

    private static InputStream open(String url) throws IOException {
        HttpURLConnection u = (HttpURLConnection) new URL(url).openConnection();
        u.setConnectTimeout(12000);
        u.setReadTimeout(30000);
        u.setUseCaches(false);
        if (u.getResponseCode() != 200) { u.disconnect(); throw new IOException("answer " + u.getResponseCode()); }
        return u.getInputStream();
    }

    // ------------------------------------------------------------ is it running?
    /** What the server says about itself, or null when nobody answers. */
    static String health() {
        HttpURLConnection u = null;
        try {
            u = (HttpURLConnection) new URL("http://127.0.0.1:" + PORT + "/healthz").openConnection();
            u.setConnectTimeout(1500);
            u.setReadTimeout(2500);
            if (u.getResponseCode() != 200) return null;
            try (InputStream i = u.getInputStream()) { String s = text(i); return s.contains("bobahome-together") ? s : null; }
        } catch (IOException e) { return null; } finally { if (u != null) u.disconnect(); }
    }

    // ------------------------------------------------------------ small helpers
    static void write(InputStream i, File f, long most) throws IOException {
        try (OutputStream o = new FileOutputStream(f)) {
            byte[] b = new byte[65536];
            long all = 0;
            for (int n; (n = i.read(b)) > 0; ) { if ((all += n) > most) throw new IOException("too large"); o.write(b, 0, n); }
        }
    }

    static String text(InputStream i) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        for (int n; (n = i.read(b)) > 0 && o.size() < 1 << 20; ) o.write(b, 0, n);
        return new String(o.toByteArray(), StandardCharsets.UTF_8).trim();
    }

    static void wipe(File f) {
        File[] in = f.listFiles();
        for (File x : in == null ? Collections.<File>emptyList() : Arrays.asList(in)) wipe(x);
        f.delete();
    }
}
