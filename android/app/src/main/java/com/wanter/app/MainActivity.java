package com.wanter.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Locale;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private float safeTopPx = 0f;
    private float safeBottomPx = 0f;
    private float safeLeftPx = 0f;
    private float safeRightPx = 0f;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        final View contentView = findViewById(android.R.id.content);
        if (this.getBridge() != null && this.getBridge().getWebView() != null) {
            WebView webView = this.getBridge().getWebView();
            webView.addJavascriptInterface(new SafeAreaBridge(), "WanterSafeArea");
            webView.addJavascriptInterface(new DownloadsBridge(), "WanterDownloads");
        }

        if (contentView != null) {
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (view, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());

                // Capacitor SystemBars ya ajusta el padding inferior del DecorView para el teclado (ime.bottom).
                // No aplicar padding extra aquí para evitar doble desplazamiento y el espacio gris vacío.
                view.setPadding(0, 0, 0, 0);

                float density = getResources().getDisplayMetrics().density;
                if (density <= 0f) density = 1f;

                safeTopPx = bars.top / density;
                safeBottomPx = ime.bottom > 0 ? 0f : (bars.bottom / density);
                safeLeftPx = bars.left / density;
                safeRightPx = bars.right / density;

                inyectarSafeAreaEnWebView();
                return windowInsets;
            });
            ViewCompat.requestApplyInsets(contentView);
        }
    }

    private void inyectarSafeAreaEnWebView() {
        if (this.getBridge() == null) return;
        final WebView webView = this.getBridge().getWebView();
        if (webView == null) return;

        final String js = String.format(
            Locale.US,
            "(function(){var r=document.documentElement;if(!r)return;" +
            "r.style.setProperty('--safe-area-top','%.2fpx');" +
            "r.style.setProperty('--safe-area-bottom','%.2fpx');" +
            "r.style.setProperty('--safe-area-left','%.2fpx');" +
            "r.style.setProperty('--safe-area-right','%.2fpx');})();",
            safeTopPx,
            safeBottomPx,
            safeLeftPx,
            safeRightPx
        );

        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private final class SafeAreaBridge {
        @JavascriptInterface
        public String getInsetsJson() {
            return String.format(
                Locale.US,
                "{\"top\":%.2f,\"bottom\":%.2f,\"left\":%.2f,\"right\":%.2f}",
                safeTopPx,
                safeBottomPx,
                safeLeftPx,
                safeRightPx
            );
        }
    }

    private final class DownloadsBridge {
        @JavascriptInterface
        public String saveBase64File(String fileName, String mimeType, String base64Data) {
            JSONObject result = new JSONObject();
            try {
                String cleanName = (fileName == null ? "archivo-wanter" : fileName)
                    .replaceAll("[^a-zA-Z0-9._-]", "_");
                if (cleanName.isEmpty()) cleanName = "archivo-wanter";

                String safeMime = (mimeType == null || mimeType.trim().isEmpty())
                    ? "application/octet-stream"
                    : mimeType.trim();

                String payload = base64Data == null ? "" : base64Data.trim();
                int commaIdx = payload.indexOf(',');
                if (payload.startsWith("data:") && commaIdx >= 0) {
                    payload = payload.substring(commaIdx + 1);
                }
                byte[] bytes = Base64.decode(payload, Base64.DEFAULT);

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, cleanName);
                    values.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Wanter");
                    values.put(MediaStore.Downloads.IS_PENDING, 1);

                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        throw new IllegalStateException("No se pudo crear archivo en Descargas");
                    }

                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        if (out == null) {
                            throw new IllegalStateException("No se pudo abrir flujo de escritura");
                        }
                        out.write(bytes);
                        out.flush();
                    }

                    values.clear();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(uri, values, null, null);

                    result.put("ok", true);
                    result.put("location", "Descargas/Wanter/" + cleanName);
                    result.put("uri", uri.toString());
                    return result.toString();
                }

                File baseDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                File wanterDir = new File(baseDir, "Wanter");
                if (!wanterDir.exists() && !wanterDir.mkdirs()) {
                    throw new IllegalStateException("No se pudo crear carpeta Descargas/Wanter");
                }
                File target = new File(wanterDir, cleanName);
                try (FileOutputStream fos = new FileOutputStream(target)) {
                    fos.write(bytes);
                    fos.flush();
                }
                MediaScannerConnection.scanFile(
                    MainActivity.this,
                    new String[] { target.getAbsolutePath() },
                    new String[] { safeMime },
                    null
                );
                result.put("ok", true);
                result.put("location", "Descargas/Wanter/" + cleanName);
                return result.toString();
            } catch (Exception e) {
                try {
                    result.put("ok", false);
                    result.put("error", e.getMessage() != null ? e.getMessage() : "Error guardando archivo");
                } catch (Exception ignored) {}
                return result.toString();
            }
        }
    }
}
