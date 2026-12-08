package com.wsqm1990.fornow;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;

/**
 * What happened to the sound, for whoever is fixing it: the last ~150 events of the background audio
 * (start, pauses and why, audio focus, screen on/off, the output device, late clock ticks, a sound that
 * failed to open, the stream starving). Kept on the phone and shown in the app's Diagnostics, so a
 * problem with the screen off can be read afterwards. Nothing leaves the phone.
 */
final class SomLog {
    private static final String PREFS = "fn_somlog";
    private static final int MAX = 150;
    private static JSONArray itens;

    private SomLog() { }

    private static JSONArray carregar(Context c) {
        if (itens == null) {
            try { itens = new JSONArray(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("log", "[]")); }
            catch (Exception e) { itens = new JSONArray(); }
        }
        return itens;
    }

    /** One line, with the time; also goes to logcat. */
    static synchronized void add(Context c, String txt) {
        Log.i(ForNowPlugin.TAG, "somlog " + txt);
        if (c == null) return;
        try {
            JSONArray a = carregar(c);
            a.put(System.currentTimeMillis() + "|" + txt);
            if (a.length() > MAX) {
                JSONArray b = new JSONArray();
                for (int i = a.length() - MAX; i < a.length(); i++) b.put(a.get(i));
                itens = a = b;
            }
            SharedPreferences.Editor e = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
            e.putString("log", a.toString()).apply();
        } catch (Exception ignored) { }
    }

    static synchronized JSONArray todos(Context c) {
        try { return new JSONArray(carregar(c).toString()); } catch (Exception e) { return new JSONArray(); }
    }

    static synchronized void limpar(Context c) {
        itens = new JSONArray();
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("log").apply();
    }
}
