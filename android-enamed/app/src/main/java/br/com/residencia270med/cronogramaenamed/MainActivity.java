package br.com.residencia270med.cronogramaenamed;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Abre o Cronograma ENAMED publicado no GitHub Pages dentro de um WebView.
 * O progresso fica salvo no armazenamento do próprio app (localStorage do WebView), que persiste
 * entre aberturas e atualizações. O service worker do site guarda uma cópia para uso sem internet.
 */
public class MainActivity extends Activity {
    static final String URL = "https://residencia270med.github.io/residencia270-pwa/enamed/";
    static final String HOST = "residencia270med.github.io";
    static final int REQ_ARQUIVO = 10, REQ_PERM = 11;

    WebView web;
    ValueCallback<Uri[]> escolha;
    String pendNome, pendConteudo;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0a0f1c"));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);

        web.addJavascriptInterface(new Ponte(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost()) || "file".equals(u.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadUrl("file:///android_asset/offline.html");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onJsConfirm(WebView v, String url, String msg, final JsResult res) {
                new AlertDialog.Builder(MainActivity.this).setMessage(msg)
                        .setPositiveButton("OK", (d, w) -> res.confirm())
                        .setNegativeButton("Cancelar", (d, w) -> res.cancel())
                        .setOnCancelListener(d -> res.cancel()).show();
                return true;
            }
            @Override
            public boolean onJsAlert(WebView v, String url, String msg, final JsResult res) {
                new AlertDialog.Builder(MainActivity.this).setMessage(msg)
                        .setPositiveButton("OK", (d, w) -> res.confirm())
                        .setOnCancelListener(d -> res.confirm()).show();
                return true;
            }
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (escolha != null) escolha.onReceiveValue(null);
                escolha = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try { startActivityForResult(Intent.createChooser(i, "Escolha o backup (.json)"), REQ_ARQUIVO); }
                catch (Exception e) { escolha = null; return false; }
                return true;
            }
        });

        if (b != null) web.restoreState(b);
        else web.loadUrl(URL);
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }

    @Override protected void onPause() {
        // garante que o que está na tela foi gravado antes de o app ir para segundo plano
        web.evaluateJavascript("try{salvar()}catch(e){}", null);
        super.onPause();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_ARQUIVO && escolha != null) {
            Uri u = (res == RESULT_OK && data != null) ? data.getData() : null;
            escolha.onReceiveValue(u != null ? new Uri[]{u} : null);
            escolha = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(function(){try{return voltarApp()}catch(e){return false}})()", r -> {
            if (!"true".equals(r)) {
                if (web.canGoBack() && !String.valueOf(web.getUrl()).startsWith(URL)) web.goBack();
                else finish();
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] p, int[] g) {
        if (req == REQ_PERM && pendNome != null) {
            if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) gravar(pendNome, pendConteudo);
            else Toast.makeText(this, "Sem permissão para salvar o arquivo", Toast.LENGTH_LONG).show();
            pendNome = pendConteudo = null;
        }
    }

    void gravar(String nome, String conteudo) {
        try {
            byte[] bytes = conteudo.getBytes(StandardCharsets.UTF_8);
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, nome);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(bytes); }
            } else {
                File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                dir.mkdirs();
                try (OutputStream o = new FileOutputStream(new File(dir, nome))) { o.write(bytes); }
            }
            Toast.makeText(this, "Backup salvo em Downloads: " + nome, Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, "Não foi possível salvar: " + e.getMessage(), Toast.LENGTH_LONG).show();
        }
    }

    class Ponte {
        @JavascriptInterface
        public void salvar(final String nome, final String conteudo) {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT < 29 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    pendNome = nome; pendConteudo = conteudo;
                    requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_PERM);
                } else gravar(nome, conteudo);
            });
        }
        @JavascriptInterface
        public void recarregar() { runOnUiThread(() -> web.loadUrl(URL)); }
        @JavascriptInterface
        public boolean ehApp() { return true; }
    }
}
