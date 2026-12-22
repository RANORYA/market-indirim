# Kurulum
## 1. Veri toplayıcı (GitHub, ücretsiz)
1. GitHub'da herkese açık bir depo aç, bu klasörün içindekileri (.github dahil) yükle.
2. Actions > indirim-topla > Run workflow. Kayıtta her market için bulunan kampanya sayısı yazar.
3. Bir market 0 gösterirse kayıttaki çıktıyı Claude'a gönder.

## 2. Uygulama (bilgisayarda Node.js gerekir)
    npx create-expo-app@latest market --template blank
    cd market
    npx expo install expo-notifications @react-native-async-storage/async-storage
`uygulama/App.js` dosyasını `market/App.js` üzerine kopyala, içindeki KULLANICI/DEPO kısmını değiştir.

## 3. Android APK
    npx eas-cli@latest build -p android --profile preview
İlk seferde ücretsiz Expo hesabı ister. `eas.json` içinde preview profili şöyle olmalı:
    {"build":{"preview":{"android":{"buildType":"apk"}}}}

## Elle kampanya ekleme (elle.json)
    [{"market":"ŞOK","baslik":"Hafta sonu fırsatları","baslangic":"2026-12-26","bitis":"2026-12-27","url":""}]
