package com.wanter.app;

import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;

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
            this.getBridge().getWebView().addJavascriptInterface(new SafeAreaBridge(), "WanterSafeArea");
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
}
