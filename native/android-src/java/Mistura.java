package com.wsqm1990.fornow;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.os.Build;
import android.util.Log;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.ArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.atomic.AtomicReference;

/**
 * The background as ONE stream, mixed here, the way music apps play.
 *
 * Before, every sound of a mix was its own system player (MediaPlayer, decoded outside the app) and
 * every tone its own audio track. On Walter's Poco X6 Pro (HyperOS) with Bluetooth earbuds and the
 * screen off that crackled and dropped out, while other apps played fine: they decode in their own
 * process and send a single stream. This does the same. Each layer decodes its file (Opus at 48 kHz;
 * other rates are resampled) or makes its tone; the layers are added up with their volumes, and every
 * fade, crossfade and loop joint is computed sample by sample before one AudioTrack plays the sum.
 * A soft limiter rounds the rare peaks where layers add up past full scale instead of clipping them.
 *
 * Threads: the page's changes arrive on the main thread and only touch small fields under {@code trava}.
 * The mixing thread only adds up and writes: it never waits for a file to open or close. Opening a
 * decoder can take a moment, and on the emulator that wait made the stream starve; so files are opened
 * (and their first half second decoded) and released on a helper thread, and the next file of a layer
 * is ready seconds before its crossfade. The output is 16-bit PCM, like the music players that play
 * fine on that phone, with half a second in hand, and it starts only once that half second is written.
 */
final class Mistura {
    static final int SR = 48000;
    private static final int BLOCO = 960;                       // 20 ms per block
    private static final float LIMIAR = 0.85f;                   // the soft limiter starts here
    private static final float PASSO_CAMADA = 0.013f;            // a layer glides 0 -> 1 in about 1.5 s
    private static final float PASSO_MESTRE = 0.025f;            // the overall volume follows the service in ~0.8 s
    private static final int EM_MAOS = SR / 2;                   // frames the output holds (half a second)
    private static final long PREPARO = 5L * SR;                 // the next file opens this long before its crossfade

    interface Ouvinte {
        /** A layer with a list of songs moved on to its next one (called on the mixing thread). */
        void faixaMudou(GuiaService.Camada c);
    }

    // ------------------------------------------------------------------------------------------ a file

    /** One file being decoded into stereo float at 48 kHz, a little ahead of the mix. */
    static final class Decod {
        final String nome;
        private final MediaExtractor ex = new MediaExtractor();
        private MediaCodec cod;
        private final MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        private int canais = 2, taxa = SR;
        private boolean float32 = false, fimEntrada = false, fimSaida = false;
        private final float[] anel = new float[SR * 4];         // 2 s of stereo
        private int cab = 0, qtd = 0;                           // read head and samples waiting (both even)
        private double frac = 0;                                // between two frames, for other sample rates
        long durQuadros = -1, lidos = 0;                         // in output frames (48 kHz)

        Decod(Context ctx, String nome) throws Exception {
            this.nome = nome;
            if (!Fontes.abrir(ctx, ex, nome)) throw new IllegalStateException("não abriu");
            MediaFormat fmt = null;
            for (int i = 0; i < ex.getTrackCount(); i++) {
                MediaFormat f = ex.getTrackFormat(i);
                String m = f.getString(MediaFormat.KEY_MIME);
                if (m != null && m.startsWith("audio/")) { ex.selectTrack(i); fmt = f; break; }
            }
            if (fmt == null) { ex.release(); throw new IllegalStateException("sem faixa de áudio"); }
            if (fmt.containsKey(MediaFormat.KEY_DURATION)) durQuadros = fmt.getLong(MediaFormat.KEY_DURATION) * SR / 1000000L;
            if (fmt.containsKey(MediaFormat.KEY_CHANNEL_COUNT)) canais = Math.max(1, fmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT));
            if (fmt.containsKey(MediaFormat.KEY_SAMPLE_RATE)) taxa = fmt.getInteger(MediaFormat.KEY_SAMPLE_RATE);
            try {
                cod = MediaCodec.createDecoderByType(fmt.getString(MediaFormat.KEY_MIME));
                cod.configure(fmt, null, null, 0);
                cod.start();
            } catch (Exception e) {
                soltar();
                throw e;
            }
        }

        /** Decodes until `quadros` frames are waiting or the file has ended; never waits long on the codec. */
        void encher(int quadros) {
            if (cod == null) return;
            int voltas = 0;
            try {
                while (!fimSaida && qtd < quadros * 2 && voltas++ < 64) {
                    if (!fimEntrada) {
                        int ib = cod.dequeueInputBuffer(0);
                        if (ib >= 0) {
                            ByteBuffer b = cod.getInputBuffer(ib);
                            int n = b == null ? -1 : ex.readSampleData(b, 0);
                            if (n < 0) {
                                cod.queueInputBuffer(ib, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM);
                                fimEntrada = true;
                            } else {
                                cod.queueInputBuffer(ib, 0, n, Math.max(0, ex.getSampleTime()), 0);
                                ex.advance();
                            }
                        }
                    }
                    int ob = cod.dequeueOutputBuffer(info, fimEntrada ? 2000 : 0);
                    if (ob >= 0) {
                        if (info.size > 0) {
                            ByteBuffer o = cod.getOutputBuffer(ob);
                            if (o != null) {
                                o.position(info.offset);
                                o.limit(info.offset + info.size);
                                guardar(o.slice().order(ByteOrder.nativeOrder()));
                            }
                        }
                        cod.releaseOutputBuffer(ob, false);
                        if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) fimSaida = true;
                    } else if (ob == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                        MediaFormat f = cod.getOutputFormat();
                        if (f.containsKey(MediaFormat.KEY_CHANNEL_COUNT)) canais = Math.max(1, f.getInteger(MediaFormat.KEY_CHANNEL_COUNT));
                        if (f.containsKey(MediaFormat.KEY_SAMPLE_RATE)) taxa = f.getInteger(MediaFormat.KEY_SAMPLE_RATE);
                        float32 = Build.VERSION.SDK_INT >= 24 && f.containsKey(MediaFormat.KEY_PCM_ENCODING) && f.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT;
                    } else if (ob == MediaCodec.INFO_TRY_AGAIN_LATER && fimEntrada) {
                        break;                                      // the codec is finishing; next block
                    }
                }
            } catch (Exception e) {
                Log.w(ForNowPlugin.TAG, "decodificar " + nome, e);
                fimEntrada = fimSaida = true;                       // treat as the end: the layer goes on to the next copy
            }
        }

        private void guardar(ByteBuffer pcm) {
            int amostras = float32 ? pcm.remaining() / 4 : pcm.remaining() / 2;
            int quadros = amostras / canais;
            for (int q = 0; q < quadros; q++) {
                float l, r;
                if (float32) {
                    l = pcm.getFloat();
                    r = canais > 1 ? pcm.getFloat() : l;
                    for (int k = 2; k < canais; k++) pcm.getFloat();
                } else {
                    l = pcm.getShort() / 32768f;
                    r = canais > 1 ? pcm.getShort() / 32768f : l;
                    for (int k = 2; k < canais; k++) pcm.getShort();
                }
                if (qtd + 2 > anel.length) return;                  // never happens: we keep well under 2 s
                int p = (cab + qtd) % anel.length;
                anel[p] = l;
                anel[p + 1] = r;
                qtd += 2;
            }
        }

        /** Adds up to n frames into mix from frame `de`, with a gain gliding g0 -> g1; returns the frames given. */
        int somar(float[] mix, int de, int n, float g0, float g1) {
            if (taxa == SR || taxa <= 0) {
                int q = Math.min(n, qtd / 2);
                for (int i = 0; i < q; i++) {
                    float g = g0 + (g1 - g0) * i / n;
                    int k = 2 * (de + i);
                    mix[k] += anel[cab] * g;
                    mix[k + 1] += anel[cab + 1] * g;
                    cab += 2;
                    if (cab >= anel.length) cab = 0;
                }
                qtd -= q * 2;
                lidos += q;
                return q;
            }
            double passo = taxa / (double) SR;
            int i = 0;
            while (i < n && qtd >= 4) {
                int p1 = cab + 2 >= anel.length ? 0 : cab + 2;
                float a = (float) frac;
                float l = anel[cab] + (anel[p1] - anel[cab]) * a;
                float r = anel[cab + 1] + (anel[p1 + 1] - anel[cab + 1]) * a;
                float g = g0 + (g1 - g0) * i / n;
                int k = 2 * (de + i);
                mix[k] += l * g;
                mix[k + 1] += r * g;
                i++;
                frac += passo;
                while (frac >= 1 && qtd >= 4) {
                    frac -= 1;
                    cab += 2;
                    if (cab >= anel.length) cab = 0;
                    qtd -= 2;
                }
            }
            lidos += i;
            return i;
        }

        boolean acabou() { return fimSaida && qtd < (taxa == SR ? 2 : 4); }

        /** Frames still to play (from the length in the file), or -1 if the file did not say. */
        long restante() { return durQuadros > 0 ? Math.max(0, durQuadros - lidos) : (acabou() ? 0 : -1); }

        void soltar() {
            try { if (cod != null) cod.stop(); } catch (Exception ignored) { }
            try { if (cod != null) cod.release(); } catch (Exception ignored) { }
            cod = null;
            try { ex.release(); } catch (Exception ignored) { }
        }
    }

    // ------------------------------------------------------------------------------------------ a tone

    /** A tone made here (the same recipes as Tom: tom:, iso:, ruido:rosa:), added into the mix. */
    static final class Gerador {
        private static final int TOM = 0, ISO = 1, RUIDO = 2;
        private static final double ROSA_NORMA = 0.3282;
        private final int tipo;
        private final double passoE, passoD, passoM, amp, harm, prof;
        private double fe = 0, fd = 0, fm = 0;
        private final double[][] rosa = new double[2][7];
        private long semente = System.nanoTime() | 1L;

        static Gerador de(String nome) {
            try {
                String[] p = nome.split(":");
                if (p[0].equals("tom")) {
                    double e = num(p[1]), d = num(p[2]), a = num(p[3]), h = p.length > 4 ? num(p[4]) : 0;
                    if (faixa(e, 20, 4000) && faixa(d, 20, 4000) && faixa(a, 1e-6, 0.5) && faixa(h, 0, 0.5)) return new Gerador(TOM, e, d, 0, a, h, 0);
                } else if (p[0].equals("iso")) {
                    double c = num(p[1]), r = num(p[2]), a = num(p[3]);
                    if (faixa(c, 20, 4000) && faixa(r, 0.5, 100) && faixa(a, 1e-6, 0.5)) return new Gerador(ISO, c, c, r, a, 0, 1);
                } else if (p[0].equals("ruido") && p[1].equals("rosa")) {
                    double r = num(p[2]), pr = num(p[3]), a = num(p[4]);
                    if (faixa(r, 0.5, 100) && faixa(pr, 0, 1) && faixa(a, 1e-6, 0.5)) return new Gerador(RUIDO, 0, 0, r, a, 0, pr);
                }
                Log.w(ForNowPlugin.TAG, "receita fora do limite " + nome);
            } catch (Exception ex) {
                Log.w(ForNowPlugin.TAG, "receita " + nome, ex);
            }
            return null;
        }

        private static double num(String s) { return Double.parseDouble(s); }
        private static boolean faixa(double v, double min, double max) { return v >= min && v <= max; }

        private Gerador(int tipo, double e, double d, double ritmo, double a, double h, double prof) {
            this.tipo = tipo;
            passoE = 2 * Math.PI * e / SR;
            passoD = 2 * Math.PI * d / SR;
            passoM = 2 * Math.PI * ritmo / SR;
            amp = a;
            harm = h;
            this.prof = prof;
        }

        private double branco() {
            long x = semente;
            x ^= x >>> 12;
            x ^= x << 25;
            x ^= x >>> 27;
            semente = x;
            long r = x * 0x2545F4914F6CDD1DL;
            return ((r >>> 11) * 0x1.0p-53 * 2 - 1) * 1.7320508075688772;
        }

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

        void somar(float[] mix, int n, float g0, float g1) {
            final double volta = 2 * Math.PI;
            for (int i = 0; i < n; i++) {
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
                float g = g0 + (g1 - g0) * i / n;
                mix[2 * i] += (float) l * g;
                mix[2 * i + 1] += (float) r * g;
                fe += passoE;
                if (fe >= volta) fe -= volta;
                fd += passoD;
                if (fd >= volta) fd -= volta;
                fm += passoM;
                if (fm >= volta) fm -= volta;
            }
        }
    }

    // ------------------------------------------------------------------------------------------ a layer

    private static final class Voz {
        final GuiaService.Camada c;
        Decod atual, proximo;
        Gerador tom;
        long cruzTotal = 0, cruzFeito = 0;      // frames of the crossfade now running
        float g = 0f;                           // this layer's gain now (glides to its volume)
        boolean aberta = false, comecou = false;
        int pular = 0;                          // the page asked for the next song: crossfade length in ms
        int pularMs = 0;                        // ...waiting for that song to open
        // the next file, opened on the helper thread; the mixing thread takes it when it is needed
        final AtomicReference<Decod> pronto = new AtomicReference<>();
        volatile int prontoK = -1;
        volatile boolean pedido = false, morta = false, desistiu = false;
        Voz(GuiaService.Camada c) { this.c = c; }
    }

    // ------------------------------------------------------------------------------------------ the mixer

    private final Context ctx;
    private final Ouvinte ouvinte;
    private final Object trava = new Object();
    private final ArrayList<Voz> vozes = new ArrayList<>();
    private volatile AudioTrack saida;
    private int capacidade = 0, naFila = 0;         // the output's size and what was written before it started (frames)
    private volatile boolean tocando = false;       // the output was started
    private final Thread fio;
    private final ExecutorService ajudante = Executors.newSingleThreadExecutor(new ThreadFactory() {
        @Override public Thread newThread(Runnable r) { Thread t = new Thread(r, "fn-mistura-arquivos"); t.setDaemon(true); return t; }
    });
    private volatile boolean vivo = true, pausado = false;
    private float mestreAlvo = 0f, mestre = 0f;
    private boolean apagando = false;
    private float passoApagar = 0f;
    private int underrunsAntes = 0;
    private long ultimaConferida = 0;

    Mistura(Context ctx, Ouvinte ouvinte) {
        this.ctx = ctx.getApplicationContext();
        this.ouvinte = ouvinte;
        saida = novaSaida();
        capacidade = capacidadeDe(saida);
        fio = new Thread(new Runnable() { @Override public void run() { rodar(); } }, "fn-mistura");
        fio.start();
    }

    /** The output, not started yet: it starts once its half second is written, so it never begins starved. */
    private static AudioTrack novaSaida() {
        int min = AudioTrack.getMinBufferSize(SR, AudioFormat.CHANNEL_OUT_STEREO, AudioFormat.ENCODING_PCM_16BIT);
        AudioTrack t = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build())
                .setAudioFormat(new AudioFormat.Builder()
                        .setSampleRate(SR)
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
                        .build())
                .setTransferMode(AudioTrack.MODE_STREAM)
                .setBufferSizeInBytes(Math.max(min * 2, EM_MAOS * 4))
                .build();
        if (t.getState() != AudioTrack.STATE_INITIALIZED) {
            t.release();
            throw new IllegalStateException("audio track not initialized");
        }
        return t;
    }

    private static int capacidadeDe(AudioTrack t) {
        try { return Math.max(0, t.getBufferSizeInFrames()); } catch (Exception e) { return 0; }
    }

    private void comecarSaida() {
        try { saida.play(); } catch (Exception ignored) { }
        tocando = true;
    }

    // ---- from the service (main thread)

    /** The layers to play: new ones come in from silence, the ones marked "saindo" fade out and go. */
    void definir(java.util.List<GuiaService.Camada> camadas) {
        synchronized (trava) {
            for (GuiaService.Camada c : camadas) {
                boolean tem = false;
                for (Voz v : vozes) if (v.c == c) { tem = true; break; }
                if (!tem) vozes.add(new Voz(c));
            }
        }
    }

    /** The overall volume (start fade, quieter under the voice, audio focus, end fade), from the service's clock. */
    void mestre(float v) { synchronized (trava) { if (!apagando) mestreAlvo = Math.max(0f, Math.min(1f, v)); } }

    /** Starts from silence (the whole background fades in). */
    void zerar() { synchronized (trava) { mestre = 0f; } }

    void pular(GuiaService.Camada c, int ms) {
        synchronized (trava) { for (Voz v : vozes) if (v.c == c) v.pular = Math.max(100, ms); }
    }

    void pausar() {
        synchronized (trava) { pausado = true; }
        try { saida.pause(); } catch (Exception ignored) { }
    }

    void retomar() {
        comecarSaida();
        synchronized (trava) { pausado = false; trava.notifyAll(); }
    }

    /** Fades everything out over ms, then stops by itself. */
    void apagar(long ms) {
        synchronized (trava) {
            apagando = true;
            mestreAlvo = 0f;
            passoApagar = Math.max(0.001f, BLOCO / (Math.max(100L, ms) * (SR / 1000f)));
            pausado = false;
            trava.notifyAll();
        }
        comecarSaida();
    }

    /** Stops now. */
    void parar() {
        vivo = false;
        synchronized (trava) { pausado = false; trava.notifyAll(); }
        try { saida.pause(); } catch (Exception ignored) { }
        try { saida.flush(); } catch (Exception ignored) { }
        try { fio.join(500); } catch (Exception ignored) { }
        fechar();
    }

    // ---- the mixing thread

    private void rodar() {
        try { android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_URGENT_AUDIO); } catch (Exception ignored) { }
        final float[] mix = new float[BLOCO * 2];
        final short[] pcm = new short[BLOCO * 2];
        try {
            while (vivo) {
                synchronized (trava) {
                    while (vivo && pausado) {
                        try { trava.wait(); } catch (InterruptedException e) { return; }
                    }
                }
                if (!vivo) break;
                abrirNovas();
                java.util.Arrays.fill(mix, 0f);
                ArrayList<Voz> lista;
                float m0, m1;
                synchronized (trava) {
                    m0 = mestre;
                    float passo = apagando ? passoApagar : PASSO_MESTRE;
                    if (Math.abs(mestreAlvo - mestre) <= passo) mestre = mestreAlvo;
                    else mestre += mestreAlvo > mestre ? passo : -passo;
                    m1 = mestre;
                    lista = new ArrayList<>(vozes);
                }
                for (Voz v : lista) somarVoz(v, mix, m0, m1);
                limitar(mix);
                paraPcm(mix, pcm);
                // a fresh output starts once it holds its half second (a write would wait forever on a stopped one)
                if (!tocando && naFila + BLOCO > capacidade) comecarSaida();
                int w;
                try { w = saida.write(pcm, 0, pcm.length, AudioTrack.WRITE_BLOCKING); } catch (Exception e) { w = -1; }
                if (w < 0) refazerSaida(w);
                else if (!tocando) naFila += w / 2;
                conferirFalhas();
                ArrayList<Voz> foram = null;
                synchronized (trava) {
                    for (int i = vozes.size() - 1; i >= 0; i--) {
                        Voz v = vozes.get(i);
                        if (v.c.saindo && v.g <= 0f) {
                            if (foram == null) foram = new ArrayList<>();
                            foram.add(v);
                            v.c.terminada = true;
                            vozes.remove(i);
                        }
                    }
                    if (apagando && mestre <= 0f) vivo = false;
                }
                if (foram != null) for (Voz v : foram) soltarVoz(v);
            }
        } catch (Throwable t) {
            Log.e(ForNowPlugin.TAG, "mistura parou", t);
            SomLog.add(ctx, "a mistura parou: " + t.getClass().getSimpleName() + " " + t.getMessage());
        }
        if (apagando) fechar();
    }

    /** Layers that just arrived: make their tone here, or ask for their first file. */
    private void abrirNovas() {
        ArrayList<Voz> lista;
        synchronized (trava) { lista = new ArrayList<>(vozes); }
        for (Voz v : lista) {
            if (v.aberta) continue;
            v.aberta = true;
            String[] l = v.c.lista;
            if (l.length == 0) continue;
            if (Tom.eh(l[0])) {
                v.tom = Gerador.de(l[0]);
                if (v.tom != null) Log.i(ForNowPlugin.TAG, "som " + l[0] + " (1/1)");
                else SomLog.add(ctx, "receita de tom inválida: " + l[0]);
                continue;
            }
            pedirArquivo(v, 0);
        }
    }

    private Decod abrir(String nome) {
        try {
            return new Decod(ctx, nome);
        } catch (Exception e) {
            Log.w(ForNowPlugin.TAG, "som " + nome, e);
            SomLog.add(ctx, "não abriu " + nome + ": " + e.getMessage());
            return null;
        }
    }

    /**
     * Opens, on the helper thread, the layer's file `desde` places after the current one (0 = the current
     * one, 1 = the next; a file that does not open is skipped) and decodes its first half second.
     */
    private void pedirArquivo(final Voz v, final int desde) {
        if (v.pedido || v.desistiu || v.pronto.get() != null) return;
        v.pedido = true;
        final String[] l = v.c.lista;
        final int base = v.c.faixa;
        try {
            ajudante.execute(new Runnable() {
                @Override public void run() {
                    int n = l.length;
                    Decod d = null;
                    int k = -1;
                    for (int tent = desde; tent < desde + n && d == null && !v.morta; tent++) {
                        k = (base + tent) % n;
                        d = abrir(l[k]);
                    }
                    if (d == null) {
                        if (!v.morta) { v.desistiu = true; SomLog.add(ctx, "nenhum arquivo da camada abriu: " + l[0]); }
                        v.pedido = false;
                        return;
                    }
                    d.encher(SR / 2);
                    v.prontoK = k;
                    v.pronto.set(d);
                    if (v.morta) { Decod x = v.pronto.getAndSet(null); if (x != null) x.soltar(); }
                }
            });
        } catch (Exception e) {
            v.pedido = false;                               // the mixer is closing
        }
    }

    /** The file opened for this layer, if it is ready: it becomes the layer's current position in the list. */
    private Decod pegarPronto(Voz v) {
        Decod d = v.pronto.getAndSet(null);
        if (d == null) return null;
        v.pedido = false;
        String[] l = v.c.lista;
        int n = l.length, k = v.prontoK;
        boolean primeira = !v.comecou;
        v.comecou = true;
        v.c.faixa = k;
        Log.i(ForNowPlugin.TAG, (!primeira && n == 1 ? "som laço " : "som ") + l[k] + " (" + (k + 1) + "/" + n + ")");
        if (!primeira && n > 1) ouvinte.faixaMudou(v.c);
        return d;
    }

    private void somarVoz(Voz v, float[] mix, float m0, float m1) {
        if (v.tom == null && v.atual == null) {
            // the first file (or the next one, after a file ended with no crossfade) is still opening:
            // a layer coming in waits at silence (it fades in once it plays); one on its way out just goes
            boolean emenda = v.comecou;
            Decod d = pegarPronto(v);
            if (d == null) { if (v.c.saindo) v.g = 0f; return; }
            v.atual = d;
            v.pularMs = 0;
            if (emenda) SomLog.add(ctx, "emenda sem cruzamento (esperou abrir): " + d.nome);
        }
        float alvo = v.c.saindo ? 0f : v.c.alvo;
        float g0 = v.g;
        if (Math.abs(alvo - v.g) <= PASSO_CAMADA) v.g = alvo;
        else v.g += alvo > v.g ? PASSO_CAMADA : -PASSO_CAMADA;
        float a0 = g0 * m0, a1 = v.g * m1;
        if (v.tom != null) { v.tom.somar(mix, BLOCO, a0, a1); return; }
        int pular;
        synchronized (trava) { pular = v.pular; v.pular = 0; }
        if (pular > 0 && v.c.lista.length > 1) {
            if (v.proximo != null) terminarCruzamento(v);
            v.pularMs = pular;
            pedirArquivo(v, 1);
        }
        if (v.proximo == null && v.pularMs > 0) {
            Decod d = pegarPronto(v);
            if (d != null) { comecarCruzamento(v, d, v.pularMs * (long) SR / 1000); v.pularMs = 0; }
        } else if (v.proximo == null) {
            long resta = v.atual.restante(), dur = v.atual.durQuadros;
            // a song passes slowly into the next (its ending under the new one); a repeating sound joins
            // a new copy of itself with a crossfade too short to hear (or a long one, for long files)
            boolean longo = dur > 60L * SR && v.c.lista.length > 1 || dur > 120L * SR;
            long janela = longo ? 12L * SR : SR * 6 / 10;
            if (dur > 0 && resta >= 0) {
                if (resta <= janela + PREPARO) pedirArquivo(v, 1);
                if (resta <= janela) {
                    Decod d = pegarPronto(v);
                    if (d != null) comecarCruzamento(v, d, Math.max(longo ? SR * 3 / 2 : SR * 12 / 100, resta - SR * 6 / 100));
                }
            }
        }
        v.atual.encher(SR / 2);
        if (v.proximo == null) {
            int q = v.atual.somar(mix, 0, BLOCO, a0, a1);
            if (q < BLOCO && v.atual.acabou()) {
                // the file ended with no crossfade (it did not say its length, or the next was late): go on
                soltarDepois(v.atual);
                v.atual = null;
                Decod d = pegarPronto(v);
                if (d == null) { pedirArquivo(v, 1); return; }
                v.atual = d;
                v.pularMs = 0;
                d.somar(mix, q, BLOCO - q, a0, a1);
                SomLog.add(ctx, "emenda sem cruzamento: " + d.nome);
            }
            return;
        }
        v.proximo.encher(SR / 2);
        double w0 = v.cruzFeito / (double) v.cruzTotal, w1 = Math.min(1.0, (v.cruzFeito + BLOCO) / (double) v.cruzTotal);
        // equal power: the two together stay as loud as one the whole way
        float gv0 = (float) Math.cos(w0 * Math.PI / 2), gv1 = (float) Math.cos(w1 * Math.PI / 2);
        float gn0 = (float) Math.sin(w0 * Math.PI / 2), gn1 = (float) Math.sin(w1 * Math.PI / 2);
        v.atual.somar(mix, 0, BLOCO, a0 * gv0, a1 * gv1);
        v.proximo.somar(mix, 0, BLOCO, a0 * gn0, a1 * gn1);
        v.cruzFeito += BLOCO;
        if (v.cruzFeito >= v.cruzTotal || v.atual.acabou()) terminarCruzamento(v);
    }

    private void comecarCruzamento(Voz v, Decod d, long quadros) {
        v.proximo = d;
        v.cruzTotal = Math.max(BLOCO, quadros);
        v.cruzFeito = 0;
    }

    private void terminarCruzamento(Voz v) {
        Decod velho = v.atual;
        v.atual = v.proximo;
        v.proximo = null;
        v.cruzTotal = v.cruzFeito = 0;
        if (velho != null) soltarDepois(velho);
    }

    /** Releasing a decoder can take a moment too: the helper thread does it. */
    private void soltarDepois(final Decod d) {
        if (d == null) return;
        try {
            ajudante.execute(new Runnable() { @Override public void run() { d.soltar(); } });
        } catch (Exception e) {
            d.soltar();
        }
    }

    /** Rounds the peaks above LIMIAR smoothly so they never reach full scale (no hard clipping). */
    private static void limitar(float[] mix) {
        final float resto = 1f - LIMIAR;
        for (int i = 0; i < mix.length; i++) {
            float x = mix[i], a = Math.abs(x);
            if (a > LIMIAR) {
                float y = LIMIAR + resto * (float) Math.tanh((a - LIMIAR) / resto);
                mix[i] = x < 0 ? -y : y;
            }
        }
    }

    private static void paraPcm(float[] mix, short[] pcm) {
        for (int i = 0; i < mix.length; i++) {
            float x = mix[i];
            if (x > 1f) x = 1f;
            else if (x < -1f) x = -1f;
            pcm[i] = (short) Math.round(x * 32767f);
        }
    }

    private void refazerSaida(int erro) {
        SomLog.add(ctx, "a saída de áudio caiu (" + erro + "); refazendo");
        try { saida.release(); } catch (Exception ignored) { }
        try {
            saida = novaSaida();
            capacidade = capacidadeDe(saida);
            naFila = 0;
            tocando = false;
            underrunsAntes = 0;
        } catch (Exception e) {
            SomLog.add(ctx, "não refez a saída de áudio: " + e.getMessage());
            try { Thread.sleep(500); } catch (InterruptedException ignored) { }
        }
    }

    /** Every 10 s: did the stream starve (the sound would break up)? */
    private void conferirFalhas() {
        long agora = System.currentTimeMillis();
        if (agora - ultimaConferida < 10000) return;
        ultimaConferida = agora;
        if (Build.VERSION.SDK_INT < 24) return;
        try {
            int u = saida.getUnderrunCount();
            if (u > underrunsAntes) SomLog.add(ctx, "o som faltou " + (u - underrunsAntes) + " vez(es) nos últimos 10 s");
            underrunsAntes = u;
        } catch (Exception ignored) { }
    }

    /** A layer that is gone: its decoders are released on the helper thread (and a file still opening, when it opens). */
    private void soltarVoz(Voz v) {
        v.morta = true;
        soltarDepois(v.atual);
        soltarDepois(v.proximo);
        soltarDepois(v.pronto.getAndSet(null));
        v.atual = v.proximo = null;
        v.tom = null;
    }

    private void fechar() {
        ArrayList<Voz> todas;
        synchronized (trava) {
            todas = new ArrayList<>(vozes);
            vozes.clear();
        }
        for (Voz v : todas) soltarVoz(v);
        ajudante.shutdown();
        try { saida.pause(); } catch (Exception ignored) { }
        try { saida.flush(); } catch (Exception ignored) { }
        try { saida.release(); } catch (Exception ignored) { }
    }
}
