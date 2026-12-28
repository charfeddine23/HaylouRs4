import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

val versionPropsFile = rootProject.file("version.properties")
val versionProps = Properties().apply {
    if (versionPropsFile.exists()) versionPropsFile.inputStream().use(::load)
}

val keystorePropsFile = rootProject.file("keystore.properties")
val keystoreProps = Properties().apply {
    if (keystorePropsFile.exists()) keystorePropsFile.inputStream().use(::load)
}

fun resolveSigning(propKey: String, envKey: String, fileKey: String): String? =
    project.findProperty(propKey)?.toString()?.takeIf { it.isNotBlank() }
        ?: System.getenv(envKey)?.takeIf { it.isNotBlank() }
        ?: keystoreProps.getProperty(fileKey)?.takeIf { it.isNotBlank() }

val releaseStorePath = resolveSigning("KEYSTORE_FILE", "ANDROID_SIGNING_STORE_FILE", "storeFile") ?: "app/release.jks"
val releaseStoreFile = rootProject.file(releaseStorePath)
val releaseStorePassword = resolveSigning("KEYSTORE_PASSWORD", "ANDROID_SIGNING_STORE_PASSWORD", "storePassword")
val releaseKeyAlias = resolveSigning("KEY_ALIAS", "ANDROID_SIGNING_KEY_ALIAS", "keyAlias")
val releaseKeyPassword = resolveSigning("KEY_PASSWORD", "ANDROID_SIGNING_KEY_PASSWORD", "keyPassword")

val hasReleaseSigning = releaseStoreFile.exists()
    && !releaseStorePassword.isNullOrBlank()
    && !releaseKeyAlias.isNullOrBlank()
    && !releaseKeyPassword.isNullOrBlank()

android {
    namespace = "com.rs4studio"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.rs4studio.haylou"
        minSdk = 26
        targetSdk = 34
        versionCode = (project.findProperty("VERSION_CODE")?.toString()
            ?: versionProps.getProperty("VERSION_CODE")
            ?: "1").toInt()
        versionName = project.findProperty("VERSION_NAME")?.toString()
            ?: versionProps.getProperty("VERSION_NAME")
            ?: "1.0.0"
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = releaseStoreFile
                storePassword = releaseStorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword
                enableV1Signing = true
                enableV2Signing = true
            }
        }
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            isShrinkResources = false
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        getByName("debug") {
            isDebuggable = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.06.00")
    implementation(composeBom)
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-compose:1.9.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.3")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    // Room database (offline-first persistence)
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")

    // Offline QR code scanner for pairing Haylou RS4 Plus watches
    implementation("com.journeyapps:zxing-android-embedded:4.3.0")
}
