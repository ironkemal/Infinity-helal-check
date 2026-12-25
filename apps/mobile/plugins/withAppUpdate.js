// "Şimdi güncelle" uyarısı (Play In-App Updates, IMMEDIATE).
// Native proje her derlemede yeniden üretildiği için Kotlin kodu buradan eklenir:
// Gradle bağımlılığı + AppUpdate.kt + MainActivity.onResume çağrısı.
// Uygulamanın tek etkinliği MainActivity'dir; yeni giriş etkinliği eklenirse oraya da AppUpdate.check(this) konur.
const fs = require("fs");
const path = require("path");
const { withAppBuildGradle, withDangerousMod, withMainActivity } = require("expo/config-plugins");

const DEP = 'implementation("com.google.android.play:app-update:2.1.0")';

const kotlin = (pkg) => `package ${pkg}

import android.app.Activity
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.UpdateAvailability

/**
 * Play'de yeni sürüm varsa Google'ın tam ekran güncelleme ekranını açar; kullanıcı kapatıp devam edebilir.
 * Play dışından (APK) kurulumlarda bir şey yapmaz. Saatte en çok bir kez sorulur.
 */
object AppUpdate {
  private const val REQ_UPDATE = 9001
  private const val ASK_EVERY_MS = 3_600_000L
  private var asked = 0L

  fun check(act: Activity) {
    runCatching {
      val manager = AppUpdateManagerFactory.create(act)
      manager.appUpdateInfo.addOnSuccessListener { info ->
        // Yarıda kalmış güncelleme her zaman sürdürülür
        val running = info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS
        val fresh = info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE &&
          System.currentTimeMillis() - asked > ASK_EVERY_MS
        if ((running || fresh) && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE) && !act.isFinishing) {
          asked = System.currentTimeMillis()
          runCatching {
            manager.startUpdateFlowForResult(
              info, act, AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build(), REQ_UPDATE)
          }
        }
      }
    }
  }
}
`;

const RESUME = `
  override fun onResume() {
    super.onResume()
    AppUpdate.check(this)
  }
`;

function addDependency(gradle) {
  if (gradle.includes(DEP)) return gradle;
  if (!/^dependencies\s*\{/m.test(gradle)) throw new Error("withAppUpdate: build.gradle içinde dependencies bulunamadı");
  return gradle.replace(/^dependencies\s*\{/m, (m) => `${m}\n    ${DEP}`);
}

function addResume(src) {
  if (src.includes("AppUpdate.check(this)")) return src;
  // Şablon değişirse sessizce uyarısız sürüm çıkmasın: derleme dursun.
  if (/fun onResume\s*\(/.test(src)) throw new Error("withAppUpdate: MainActivity'de zaten onResume var, elle birleştir");
  const head = /class MainActivity\s*:\s*ReactActivity\(\)\s*\{/;
  if (!head.test(src)) throw new Error("withAppUpdate: MainActivity sınıfı bulunamadı");
  return src.replace(head, (m) => m + RESUME);
}

function withAppUpdate(config) {
  config = withAppBuildGradle(config, (c) => {
    c.modResults.contents = addDependency(c.modResults.contents);
    return c;
  });
  config = withMainActivity(config, (c) => {
    c.modResults.contents = addResume(c.modResults.contents);
    return c;
  });
  return withDangerousMod(config, [
    "android",
    (c) => {
      const pkg = c.android.package;
      const dir = path.join(c.modRequest.platformProjectRoot, "app/src/main/java", ...pkg.split("."));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "AppUpdate.kt"), kotlin(pkg));
      return c;
    },
  ]);
}

module.exports = withAppUpdate;
module.exports.addDependency = addDependency;
module.exports.addResume = addResume;
