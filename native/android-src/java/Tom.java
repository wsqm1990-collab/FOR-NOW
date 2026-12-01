package com.wsqm1990.fornow;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.util.Log;

/**
 * A steady sound made on the phone, sample by sample, so it never ends and has no joint. A recorded
 * tone that repeats would wobble for a moment at every joint: there two copies of the same pitch
 * overlap out of step and partly cancel each other (and a pulse would blur).
 *
 * Recipes (levels are linear, 0..0.5):
 *   tom:LEFT:RIGHT:LEVEL:HARMONIC   a tone in each ear (the same, or a few Hz apart for a binaural
 *                                   beat), with a soft second harmonic (0 = a pure tone)
 *   iso:CARRIER:RATE:LEVEL          an isochronic tone: one tone in both ears that swells and fades
 *                                   RATE times per second (a smooth pulse, no clicks)
 *   ruido:rosa:RATE:DEPTH:LEVEL     pink noise, each ear its own, pulsing RATE times per second by
 *                                   DEPTH (0..1); LEVEL is its RMS before the pulse
 */
final class Tom {
    private static final int SR = 48000;
    private static final int BLOCO = SR / 50;              // 20 ms per write
    private static final int TOM = 0, ISO = 1, RUIDO = 2;
    private static final double ROSA_NORMA = 0.3282;       // pink noise from unit white noise -> RMS 1

    private final int tipo;
    private final double passoE, passoD, passoM, amp, harm, prof;
    private final double[][] rosa = new double[2][7];      // the pink filter of each ear
    private long semente = System.nanoTime() | 1L;          // white noise: xorshift64*, cheap and lock-free
    private final AudioTrack track;
    private final Thread fio;
    private final Object trava = new Object();
    private volatile boolean vivo = true, tocando = false;
    private float volume = -1f;

    static boolean eh(String nome) {
        return nome != null && (nome.startsWith("tom:") || nome.startsWith("iso:") || nome.startsWith("ruido:"));
    }

    /** The sound a recipe describes, or null (a bad recipe, or the phone gave no audio track). */
    static Tom de(String nome) {
        try {
            String[] p = nome.split(":");
            Tom t = null;
            if (p[0].equals("tom")) {
                double e = num(p[1]), d = num(p[2]), a = num(p[3]), h = p.length > 4 ? num(p[4]) : 0;
                if (faixa(e, 20, 4000) && faixa(d, 20, 4000) && faixa(a, 1e-6, 0.5) && faixa(h, 0, 0.5)) t = new Tom(TOM, e, d, 0, a, h, 0);
            } else if (p[0].equals("iso")) {
                double c = num(p[1]), r = num(p[2]), a = num(p[3]);
                if (faixa(c, 20, 4000) && faixa(r, 0.5, 100) && faixa(a, 1e-6, 0.5)) t = new Tom(ISO, c, c, r, a, 0, 1);
            } else if (p[0].equals("ruido") && p[1].equals("rosa")) {
                double r = num(p[2]), pr = num(p[3]), a = num(p[4]);
                if (faixa(r, 0.5, 100) && faixa(pr, 0, 1) && faixa(a, 1e-6, 0.5)) t = new Tom(RUIDO, 0, 0, r, a, 0, pr);
            }
            if (t == null) Log.w(ForNowPlugin.TAG, "receita fora do limite " + nome);
            return t;
        } catch (Exception ex) {
            Log.w(ForNowPlugin.TAG, "tom " + nome, ex);
            return null;
        }
    }

    private static double num(String s) { return Double.parseDouble(s); }
    private static boolean faixa(double v, double min, double max) { return v >= min && v <= max; }

    private Tom(int tipo, double e, double d, double ritmo, double a, double h, double prof) {
        this.tipo = tipo;
        passoE = 2 * Math.PI * e / SR;
        passoD = 2 * Math.PI * d / SR;
        passoM = 2 * Math.PI * ritmo / SR;
        amp = a;
        harm = h;
        this.prof = prof;
        int min = AudioTrack.getMinBufferSize(SR, AudioFormat.CHANNEL_OUT_STEREO, AudioFormat.ENCODING_PCM_FLOAT);
        track = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build())
                .setAudioFormat(new AudioFormat.Builder()
                        .setSampleRate(SR)
                        .setEncoding(AudioFormat.ENCODING_PCM_FLOAT)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
                        .build())
                .setTransferMode(AudioTrack.MODE_STREAM)
                .setBufferSizeInBytes(Math.max(min, SR / 2 * 2 * 4))      // half a second in hand
                .build();
        if (track.getState() != AudioTrack.STATE_INITIALIZED) {
            track.release();
            throw new IllegalStateException("audio track not initialized");
        }
        volume(0f);
        fio = new Thread(new Runnable() { @Override public void run() { gerar(); } }, "fn-tom");
        fio.start();
    }

    /** White noise with variance 1 (uniform; the pink filter makes it smooth). */
    private double branco() {
        long x = semente;
        x ^= x >>> 12;
        x ^= x << 25;
        x ^= x >>> 27;
        semente = x;
        long r = x * 0x2545F4914F6CDD1DL;
        return ((r >>> 11) * 0x1.0p-53 * 2 - 1) * 1.7320508075688772;
    }

    /** Pink noise (Paul Kellet's filter) for one ear, at RMS 1; each ear draws its own. */
    private double rosa(int ouvido) {
        double[] b = rosa[ouvido];
        double w = branco();
        b[0] = 0.99886 * b[0] + w * 0.0555179;
        b[1] = 0.99332 * b[1] + w * 0.0750759;
        b[2] = 0.96900 * b[2] + w * 0.1538520;
        b[3] = 0.86650 * b[3] + w * 0.3104856;
        b[4] = 0.55000 * b[4] + w * 0.5329522;
        b[5] = -0.7616 * b[5] - w * 0.0168980;
        double s = b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] + w * 0.5362;
        b[6] = w * 0.115926;
        return s * ROSA_NORMA;
    }

    /** Writes the sound block after block; waits while paused, so the next sample follows the last one. */
    private void gerar() {
        try { android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_AUDIO); } catch (Exception ignored) { }
        final float[] b = new float[BLOCO * 2];
        final double volta = 2 * Math.PI;
        double fe = 0, fd = 0, fm = 0;
        int feito = b.length;                                  // nothing waiting to be written
        while (vivo) {
            synchronized (trava) {
                while (vivo && !tocando) {
                    try { trava.wait(); } catch (InterruptedException ex) { return; }
                }
            }
            if (!vivo) break;
            if (feito >= b.length) {
                for (int i = 0; i < BLOCO; i++) {
                    double l, r;
                    if (tipo == TOM) {
                        l = amp * (Math.sin(fe) + harm * Math.sin(2 * fe + 0.4));
                        r = amp * (Math.sin(fd) + harm * Math.sin(2 * fd + 0.4));
                    } else if (tipo == ISO) {
                        l = r = amp * (0.5 - 0.5 * Math.cos(fm)) * Math.sin(fe);
                    } else {
                        double m = amp * (1 - prof + prof * (0.5 - 0.5 * Math.cos(fm)));
                        l = m * rosa(0);
                        r = m * rosa(1);
                    }
                    b[2 * i] = (float) l;
                    b[2 * i + 1] = (float) r;
                    fe += passoE;
                    if (fe >= volta) fe -= volta;
                    fd += passoD;
                    if (fd >= volta) fd -= volta;
                    fm += passoM;
                    if (fm >= volta) fm -= volta;
                }
                feito = 0;
            }
            int w;
            try { w = track.write(b, feito, b.length - feito, AudioTrack.WRITE_BLOCKING); } catch (Exception ex) { w = -1; }
            if (w < 0) {
                Log.w(ForNowPlugin.TAG, "tom parou de escrever (" + w + ")");
                return;
            }
            if (w == 0) {
                try { Thread.sleep(10); } catch (InterruptedException ex) { return; }
            }
            feito += w;                                        // a pause can cut a block short: the rest waits
        }
    }

    void tocar() {
        synchronized (trava) { tocando = true; trava.notifyAll(); }
        try { if (track.getPlayState() != AudioTrack.PLAYSTATE_PLAYING) track.play(); } catch (Exception ex) { Log.w(ForNowPlugin.TAG, "tom play", ex); }
    }

    void pausar() {
        synchronized (trava) { tocando = false; }
        try { track.pause(); } catch (Exception ignored) { }
    }

    boolean tocando() { return tocando; }

    void volume(float v) {
        v = Math.max(0f, Math.min(1f, v));
        if (Math.abs(v - volume) < 0.001f) return;
        volume = v;
        try { track.setVolume(v); } catch (Exception ignored) { }
    }

    void soltar() {
        vivo = false;
        synchronized (trava) { tocando = false; trava.notifyAll(); }
        try { track.pause(); } catch (Exception ignored) { }
        try { track.flush(); } catch (Exception ignored) { }
        try { fio.join(400); } catch (Exception ignored) { }
        try { track.release(); } catch (Exception ignored) { }
    }
}
