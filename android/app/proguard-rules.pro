# Project-specific ProGuard/R8 rules for Gyro (Capacitor shell + WebView app).
# The Capacitor AAR ships its own consumer rules for plugins/annotations; these
# cover the WebView JS bridge and the application entry point.

# Keep the WebView JavaScript bridge methods reachable from JS at runtime.
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep the Capacitor bridge entry points (launched from the manifest, called from JS).
-keep class app.gyro.coach.MainActivity { *; }
-keep class com.getcapacitor.MessageHandler { *; }
-keep class com.getcapacitor.plugin.CapacitorCookies { *; }
-keep class com.getcapacitor.plugin.CapacitorHttp { *; }

# Preserve annotations and generic signatures read via reflection by Capacitor.
-keepattributes *Annotation*, Signature, InnerClasses, EnclosingMethod, Exceptions

# Keep line numbers for readable crash stack traces (tiny size cost).
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
