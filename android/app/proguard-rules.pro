# Capacitor, AdMob & Cordova Plugin Keep Rules for R8 / ProGuard
-keep class com.getcapacitor.** { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod public void *(com.getcapacitor.PluginCall);
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*
-keepattributes Signature,InnerClasses,EnclosingMethod
-keep class life.nobetcieczane.app.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.android.ump.** { *; }
-dontwarn com.getcapacitor.**
-dontwarn com.google.android.gms.ads.**
